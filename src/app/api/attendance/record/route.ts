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
    const { rfid_uid, student_id, student_name, device_id, timestamp } = body;

    if (!rfid_uid || !student_id || !student_name) {
      return NextResponse.json(
        { error: 'Missing required fields (rfid_uid, student_id, student_name)' },
        { status: 400 }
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
          student_id,
          student_name,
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
        student_id,
        student_name,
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
      { message: 'Attendance recorded successfully', status: 'present' },
      { status: 201 }
    );

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
