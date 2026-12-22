"""DVSA "Anonymised MOT tests and results" CSV files (one year) -> agg.duckdb, the small tables inspections.py reads.

Usage: python3 mot_aggregate.py <dir> with <dir>/r/*.csv (test results), <dir>/i/*.csv (test items) and
<dir>/lk/item_detail.csv (lookup). Needs `duckdb`, about 8 GB of memory and 30 GB of disk. See README.md.
"""
import sys
import duckdb

D = sys.argv[1]
c = duckdb.connect(f'{D}/agg.duckdb')
c.execute("set threads=4; set memory_limit='8GB'; set preserve_insertion_order=false")
c.execute(f"set temp_directory='{D}/tmp'")
# First tests ("NT") of cars and small vans (class 4). A car repaired within the hour (PRS) failed first.
c.execute(f"""create temp table t as
  select test_id, any_value(make) make, any_value(model) model, any_value(fuel_type) fuel, any_value(year(first_use_date)) yr,
         any_value(test_result) res
  from read_csv('{D}/r/*.csv', header=true, delim=',', quote='"', ignore_errors=true, columns={{
    'test_id':'BIGINT','vehicle_id':'BIGINT','test_date':'DATE','test_class_id':'VARCHAR','test_type':'VARCHAR','test_result':'VARCHAR',
    'test_mileage':'VARCHAR','postcode_area':'VARCHAR','make':'VARCHAR','model':'VARCHAR','colour':'VARCHAR','fuel_type':'VARCHAR',
    'cylinder_capacity':'VARCHAR','first_use_date':'DATE','completed_date':'VARCHAR'}})
  where test_class_id='4' and test_type='NT' and test_result in ('P','F','PRS') and year(first_use_date)>=1992 group by test_id""")
c.execute(f"""create temp table d as select rfr_id, any_value(test_item_id) item, any_value(test_item_set_section_id) sec
  from read_csv('{D}/lk/item_detail.csv', header=true, delim='|', quote='', all_varchar=true, ignore_errors=true)
  where test_class_id='4' group by rfr_id""")
c.execute(f"""create temp table f as select distinct i.test_id, cast(d.sec as int) sec, cast(d.item as int) item
  from read_csv('{D}/i/*.csv', header=true, delim=',', ignore_errors=true, columns={{
    'test_id':'BIGINT','rfr_id':'VARCHAR','rfr_type_code':'VARCHAR','loc':'VARCHAR','dang':'VARCHAR','done':'VARCHAR'}}) i
  join d using(rfr_id) where i.rfr_type_code in ('F','P')""")
c.execute("""create or replace table tk as select row_number() over () k, make, model, fuel, yr, count(*) n, sum((res<>'P')::int) bad
  from t group by all having count(*)>=20""")
c.execute('create or replace table fk as select make, model, fuel, yr, sec, item, count(*) n from f join t using(test_id) group by all')
c.execute('create or replace table fs as select make, model, fuel, yr, sec, count(distinct test_id) n from f join t using(test_id) group by all')
print(c.execute('select count(*), sum(n) from tk').fetchone())
