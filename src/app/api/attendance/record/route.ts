import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  // Create a Supabase admin client inside the handler to avoid build-time errors
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || '',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''
  );

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || (!process.env.SUPABASE_SERVICE_ROLE_KEY && !process.env.SUPABASE_SECRET_KEY)) {
    console.error('Missing Supabase environment variables');
    return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
  }

  try {
    // 1. Verify Authentication
    const authHeader = request.headers.get('authorization');
    const expectedApiKey = process.env.ESP32_API_KEY;

    if (!expectedApiKey || authHeader !== `Bearer ${expectedApiKey}`) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // 2. Parse payload
    const body = await request.json();
    const { rfid_uid, device_id, timestamp } = body;

    if (!rfid_uid) {
      return NextResponse.json(
        { error: 'Missing required field (rfid_uid)' },
        { status: 400 }
      );
    }

    // 2.1 Lookup student details from the database
    const { data: student, error: studentError } = await supabaseAdmin
      .from('students')
      .select('student_id, full_name, class_name')
      .eq('rfid_uid', rfid_uid)
      .single();

    if (studentError || !student) {
      console.warn(`Scan for unknown RFID: ${rfid_uid}`);
      // Optionally record unknown scans
      await supabaseAdmin.from('attendance').insert({
        rfid_uid,
        student_id: 'UNKNOWN',
        student_name: 'Unknown Student',
        class_name: 'N/A',
        device_id: device_id || 'UNKNOWN',
        scan_time: timestamp || new Date().toISOString(),
        status: 'invalid',
      });
      
      return NextResponse.json(
        { error: 'Student not found for this RFID' },
        { status: 404 }
      );
    }

    // 3. Prevent duplicate scans (within 1 minute)
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();

    const { data: recentScans, error: recentError } = await supabaseAdmin
      .from('attendance')
      .select('id')
      .eq('rfid_uid', rfid_uid)
      .gte('scan_time', oneMinuteAgo);

    if (recentError) {
      console.error('Error checking recent scans:', recentError);
      return NextResponse.json({ error: 'Database error' }, { status: 500 });
    }

    if (recentScans && recentScans.length > 0) {
      // It's a duplicate scan. Still record it as duplicate if we want, or just reject it.
      // For this system, we'll record it as 'duplicate' status to show on the UI as a warning.
      const { error: insertError } = await supabaseAdmin
        .from('attendance')
        .insert({
          rfid_uid,
          student_id: student.student_id,
          student_name: student.full_name,
          class_name: student.class_name,
          device_id: device_id || 'UNKNOWN',
          scan_time: timestamp || new Date().toISOString(),
          status: 'duplicate',
        });

      if (insertError) console.error('Insert duplicate error:', insertError);

      return NextResponse.json(
        { message: 'Duplicate scan ignored', status: 'duplicate' },
        { status: 429 } // Too Many Requests
      );
    }

    // 4. Insert valid attendance record
    const { error: insertError } = await supabaseAdmin
      .from('attendance')
      .insert({
        rfid_uid,
        student_id: student.student_id,
        student_name: student.full_name,
        class_name: student.class_name,
        device_id: device_id || 'UNKNOWN',
        scan_time: timestamp || new Date().toISOString(),
        status: 'present',
      });

    if (insertError) {
      console.error('Error inserting attendance:', insertError);
      return NextResponse.json({ error: 'Failed to record attendance' }, { status: 500 });
    }

    // 5. Return success
    return NextResponse.json(
      { message: `Attendance recorded for ${student.full_name}`, status: 'present' },
      { status: 201 }
    );

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
