import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { StudentManager } from '@/components/students/StudentManager';

export default async function StudentsPage() {
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data: initialStudents } = await supabase
    .from('students')
    .select('*')
    .order('full_name', { ascending: true });

  return (
    <StudentManager initialStudents={initialStudents || []} />
  );
}
