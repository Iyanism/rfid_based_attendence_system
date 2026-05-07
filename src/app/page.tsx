import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { LiveAttendance } from '@/components/attendance/LiveAttendance';

export default async function LiveAttendancePage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  // Fetch initial data on the server for faster first paint
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { data: initialRecords } = await supabase
    .from('attendance')
    .select('*')
    .gte('scan_time', startOfDay.toISOString())
    .order('scan_time', { ascending: false })
    .limit(50);

  return (
    <LiveAttendance initialRecords={initialRecords || []} />
  );
}
