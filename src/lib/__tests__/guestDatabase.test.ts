// @vitest-environment node
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { beforeAll, afterAll, describe, it, expect } from 'vitest';

const orgA = '00000000-0000-0000-0000-000000000001';
const orgB = '00000000-0000-0000-0000-000000000002';
const room = '00000000-0000-0000-0000-000000000003';
const property = '00000000-0000-0000-0000-000000000004';
const guest = '00000000-0000-0000-0000-000000000005';
const user = '00000000-0000-0000-0000-000000000006';
const db = new PGlite();
const loadFunction = (file: string, name: string) => {
  const sql = readFileSync(file, 'utf8');
  const match = sql.match(new RegExp(`CREATE OR REPLACE FUNCTION public\\.${name}\\([\\s\\S]*?\\$\\$;`, 'i'));
  if (!match) throw new Error(`Missing function ${name}`);
  return match[0];
};

beforeAll(async () => {
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.actor',true),'')::uuid $$;
    CREATE FUNCTION public.is_staff() RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.staff',true)='true' $$;
    CREATE FUNCTION public.is_guest() RETURNS boolean LANGUAGE sql AS $$ SELECT NOT public.is_staff() $$;
    CREATE FUNCTION public.is_org_member(org uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT public.is_staff() AND org=nullif(current_setting('test.org',true),'')::uuid $$;
    CREATE FUNCTION public.is_admin() RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.role',true)='admin' $$;
    CREATE FUNCTION public.is_manager() RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.role',true)='manager' $$;
    CREATE TABLE organizations(id uuid PRIMARY KEY,status text);
    CREATE TABLE properties(id uuid PRIMARY KEY,organization_id uuid,is_active boolean);
    CREATE TABLE guests(id uuid PRIMARY KEY,auth_user_id uuid,organization_id uuid,deleted_at timestamptz,name text);
    CREATE TABLE rooms(id uuid PRIMARY KEY,property_id uuid,room_number text,room_type text,price numeric,max_guests integer,description text,status text);
    CREATE TABLE bookings(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),room_id uuid,property_id uuid,guest_id uuid,check_in date,check_out date,status text,hold_expires_at timestamptz);
    CREATE TABLE room_availability(room_id uuid,date date,is_available boolean);
    CREATE TABLE user_property_access(user_id uuid,property_id uuid);
    CREATE TABLE passport_photos(guest_id uuid,storage_path text,deleted_at timestamptz);
    CREATE TABLE housekeeping_task_instances(id uuid,property_id uuid);
    CREATE FUNCTION public.property_org(prop uuid) RETURNS uuid LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ SELECT organization_id FROM properties WHERE id=prop $$;
    CREATE TABLE rate_plans(id uuid,property_id uuid,is_active boolean,min_stay integer,max_stay integer,base_price numeric,included_guests integer,extra_guest_fee numeric,name text);
    CREATE TABLE rate_plan_room_types(rate_plan_id uuid,room_type text,price_override numeric);
    CREATE TABLE rate_overrides(id uuid,property_id uuid,room_type text,date date,rate_plan_id uuid,closed boolean,min_stay integer,price numeric);
    CREATE TABLE seasonal_rules(id uuid,property_id uuid,is_active boolean,start_date date,end_date date,rate_plan_id uuid,priority integer,modifier_type text,modifier_value numeric,name text);
    CREATE TABLE day_of_week_rules(id uuid,property_id uuid,is_active boolean,day_of_week integer,rate_plan_id uuid,modifier_type text,modifier_value numeric);
    CREATE TABLE occupancy_pricing_rules(id uuid,property_id uuid,is_active boolean,occupancy_threshold integer,modifier_type text,modifier_value numeric);
    CREATE TABLE discount_codes(id uuid,property_id uuid,code text,is_active boolean,start_date date,end_date date,max_usage integer,discount_type text,discount_value numeric);
    CREATE TABLE discount_code_usages(discount_code_id uuid);
    CREATE TABLE upload_rate_limits(id uuid DEFAULT gen_random_uuid(),user_id uuid,action_type text,window_start timestamptz DEFAULT now(),request_count integer);
    INSERT INTO organizations VALUES('${orgA}','active'),('${orgB}','active');
    INSERT INTO properties VALUES('${property}','${orgA}',true);
    INSERT INTO rooms VALUES('${room}','${property}','101','villa',1000,3,NULL,'available');
    INSERT INTO guests VALUES('${guest}','${user}','${orgA}',NULL,'Test guest');
    SET test.actor='${user}'; SET test.org='${orgA}'; SET test.staff='false'; SET test.role='guest';
  `);
  const portal = 'drizzle/migrations/0004_organization_guest_portals.sql';
  for (const name of ['guest_has_organization', 'can_reach_guest', 'guest_available_rooms', 'can_access_private_photo']) {
    await db.exec(loadFunction(portal, name));
  }
  await db.exec(loadFunction('drizzle/migrations/0008_guest_availability_qualified_property.sql', 'guest_available_rooms'));
  await db.exec(`CREATE FUNCTION public.can_reach_property(prop uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT public.is_org_member(public.property_org(prop)) OR public.guest_has_organization(public.property_org(prop)) $$`);
  const quote = loadFunction('drizzle/migrations/0005_guest_booking_authoritative_quote.sql', 'guest_stay_quote')
    .replace('rp record;', 'rp public.rate_plans%ROWTYPE;').replace('dc record;', 'dc public.discount_codes%ROWTYPE;');
  await db.exec(quote);
  const hardening = 'drizzle/migrations/0007_booking_overlap_and_passport_hardening.sql';
  for (const name of ['prevent_booking_overlap', 'check_booking_overlap', 'consume_passport_upload']) await db.exec(loadFunction(hardening, name));
  await db.exec(`CREATE TRIGGER prevent_overlap BEFORE INSERT OR UPDATE ON bookings FOR EACH ROW EXECUTE FUNCTION prevent_booking_overlap()`);
  await db.exec(`
    CREATE ROLE authenticated;
    GRANT USAGE ON SCHEMA public,auth TO authenticated;
    GRANT SELECT,INSERT,UPDATE,DELETE ON bookings TO authenticated;
    CREATE FUNCTION public.is_write_staff() RETURNS boolean LANGUAGE sql AS $$ SELECT public.is_staff() AND current_setting('test.role',true) IN ('admin','manager','front_desk') $$;
    ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Staff can view all bookings" ON bookings FOR SELECT TO authenticated USING(public.is_staff());
    CREATE POLICY "Staff can insert bookings" ON bookings FOR INSERT TO authenticated WITH CHECK(public.is_write_staff());
    CREATE POLICY "Staff can update bookings" ON bookings FOR UPDATE TO authenticated USING(public.is_write_staff());
    CREATE POLICY "Only Admin can delete bookings" ON bookings FOR DELETE TO authenticated USING(public.is_admin());
    CREATE POLICY "Company isolation" ON bookings AS RESTRICTIVE FOR ALL TO authenticated USING(public.can_reach_property(property_id)) WITH CHECK(public.can_reach_property(property_id));
  `);
}, 30000);
afterAll(async () => { await db.close(); });

describe('real PostgreSQL guest booking rules', () => {
  it('quotes two nights at LKR 1000 each without an optional plan or discount', async () => {
    const { rows } = await db.query<{ quote: { total: number; nights: unknown[] } }>(`SELECT guest_stay_quote('${guest}','${room}','2027-02-01','2027-02-03',1,0,NULL,NULL) quote`);
    expect(rows[0].quote.total).toBe(2000);
    expect(rows[0].quote.nights).toHaveLength(2);
  });
  it('rejects another company guest profile', async () => {
    await db.exec(`UPDATE guests SET organization_id='${orgB}' WHERE id='${guest}'`);
    await expect(db.query(`SELECT guest_stay_quote('${guest}','${room}','2027-02-01','2027-02-03',1,0,NULL,NULL)`)).rejects.toThrow('Guest booking access denied');
    await db.exec(`UPDATE guests SET organization_id='${orgA}' WHERE id='${guest}'`);
  });
  it('rejects more guests than the room capacity', async () => {
    await expect(db.query(`SELECT guest_stay_quote('${guest}','${room}','2027-02-01','2027-02-03',3,1,NULL,NULL)`)).rejects.toThrow('Guest count exceeds room capacity');
  });
  it('blocks occupied nights but leaves the checkout date open', async () => {
    await db.exec(`INSERT INTO bookings(room_id,check_in,check_out,status) VALUES('${room}','2027-02-01','2027-02-03','confirmed')`);
    expect((await db.query(`SELECT * FROM guest_available_rooms('${property}','2027-02-02','2027-02-03')`)).rows).toHaveLength(0);
    expect((await db.query(`SELECT * FROM guest_available_rooms('${property}','2027-02-03','2027-02-04')`)).rows).toHaveLength(1);
    await expect(db.exec(`INSERT INTO bookings(room_id,check_in,check_out,status) VALUES('${room}','2027-02-02','2027-02-04','confirmed')`)).rejects.toThrow('Room is already booked');
  });
  for (const status of ['cancelled', 'checked_out', 'no_show', 'archived']) {
    it(`${status} does not block an existing reservation`, async () => {
      await expect(db.exec(`INSERT INTO bookings(room_id,check_in,check_out,status) VALUES('${room}','2027-02-01','2027-02-03','${status}')`)).resolves.toBeDefined();
    });
  }
  it('expired needs_review holds do not block', async () => {
    await expect(db.exec(`INSERT INTO bookings(room_id,check_in,check_out,status,hold_expires_at) VALUES('${room}','2027-02-01','2027-02-03','needs_review',now()-interval '1 hour')`)).resolves.toBeDefined();
  });
  it('does not reveal conflict details to guests', async () => {
    await expect(db.query(`SELECT * FROM check_booking_overlap('${room}','2027-02-01','2027-02-03',NULL)`)).rejects.toThrow('Booking access denied');
  });
  it('isolates passport access by company and excludes deleted photos', async () => {
    await db.exec(`INSERT INTO passport_photos VALUES('${guest}','test-photo',NULL); SET test.staff='true'; SET test.org='${orgB}'; SET test.actor='00000000-0000-0000-0000-000000000009'`);
    expect((await db.query<{ allowed: boolean }>(`SELECT can_access_private_photo('passports','test-photo') allowed`)).rows[0].allowed).toBe(false);
    await db.exec(`SET test.org='${orgA}'`);
    expect((await db.query<{ allowed: boolean }>(`SELECT can_access_private_photo('passports','test-photo') allowed`)).rows[0].allowed).toBe(true);
    await db.exec(`UPDATE passport_photos SET deleted_at=now(); SET test.staff='false'; SET test.actor='${user}'`);
    expect((await db.query<{ allowed: boolean }>(`SELECT can_access_private_photo('passports','test-photo') allowed`)).rows[0].allowed).toBe(false);
  });
  it('allows three passport uploads per user per hour, not four', async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) results.push((await db.query<{ allowed: boolean }>(`SELECT consume_passport_upload('${user}') allowed`)).rows[0].allowed);
    expect(results).toEqual([true, true, true, false]);
  });
  it('viewers can read but cannot create, edit or delete bookings', async () => {
    await db.exec(`INSERT INTO bookings(property_id,room_id,check_in,check_out,status) VALUES('${property}','${room}','2027-03-01','2027-03-03','confirmed'); SET test.staff='true'; SET test.role='viewer'; SET ROLE authenticated`);
    try {
      expect((await db.query(`SELECT * FROM bookings WHERE property_id='${property}'`)).rows).toHaveLength(1);
      await expect(db.exec(`INSERT INTO bookings(property_id,room_id,check_in,check_out,status) VALUES('${property}','${room}','2027-03-04','2027-03-05','confirmed')`)).rejects.toThrow('row-level security');
      expect((await db.query(`UPDATE bookings SET status='cancelled' WHERE property_id='${property}' RETURNING id`)).rows).toHaveLength(0);
      expect((await db.query(`DELETE FROM bookings WHERE property_id='${property}' RETURNING id`)).rows).toHaveLength(0);
    } finally { await db.exec(`RESET ROLE; SET test.role='guest'; SET test.staff='false'`); }
  });
});