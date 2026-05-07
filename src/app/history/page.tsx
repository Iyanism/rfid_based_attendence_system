import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { format } from 'date-fns';
import { AttendanceHistory } from '@/components/attendance/AttendanceHistory';

export default async function HistoryPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  
  const today = format(new Date(), 'yyyy-MM-dd');
  
  // Calculate start and end of today
  const startDate = new Date();
  startDate.setHours(0, 0, 0, 0);
  
  const endDate = new Date();
  endDate.setHours(23, 59, 59, 999);

  const { data: initialRecords } = await supabase
    .from('attendance')
    .select('*')
    .gte('scan_time', startDate.toISOString())
    .lte('scan_time', endDate.toISOString())
    .order('scan_time', { ascending: false });

  return (
    <AttendanceHistory 
      initialRecords={initialRecords || []} 
      initialDate={today} 
    />
  );
}
