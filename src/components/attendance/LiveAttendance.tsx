'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeCheck, Users, Clock, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

type AttendanceRecord = {
  id: string;
  student_id: string;
  student_name: string;
  rfid_uid: string;
  class_name: string;
  device_id: string;
  scan_time: string;
  status: string;
};

interface LiveAttendanceProps {
  initialRecords?: AttendanceRecord[];
}

export function LiveAttendance({ initialRecords = [] }: LiveAttendanceProps) {
  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [totalPresent, setTotalPresent] = useState(() => {
    const uniqueStudents = new Set(
      initialRecords.filter(r => r.status === 'present').map(r => r.student_id)
    );
    return uniqueStudents.size;
  });
  const [lastScanned, setLastScanned] = useState<AttendanceRecord | null>(initialRecords[0] || null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mounted, setMounted] = useState(false);
  const supabase = createClient();

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 0);
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => {
      clearTimeout(timer);
      clearInterval(clockInterval);
    };
  }, []);

  const fetchRecords = useCallback(async () => {
    // Get today's start of day in UTC roughly
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .gte('scan_time', startOfDay.toISOString())
      .order('scan_time', { ascending: false })
      .limit(50); // Fetch latest 50 for live view

    if (error) {
      console.error('Error fetching attendance:', error);
      toast.error('Failed to update live attendance');
      return;
    }

    if (data) {
      setRecords(data);
      
      // Calculate total unique presents for today
      const uniqueStudents = new Set(
        data.filter(r => r.status === 'present').map(r => r.student_id)
      );
      setTotalPresent(uniqueStudents.size);

      // Check if there's a new record
      if (data.length > 0) {
        setLastScanned((prevLast) => {
          if (!prevLast || prevLast.id !== data[0].id) {
            return data[0];
          }
          return prevLast;
        });
      }
    }
  }, [supabase]);

  useEffect(() => {
    // Only fetch if we don't have initial records or for regular polling
    const interval = setInterval(() => {
      fetchRecords();
    }, 3000);

    return () => {
      clearInterval(interval);
    };
  }, [fetchRecords]);

  const getStatusBadge = (status: string) => {
    if (status === 'present') {
      return (
        <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 border border-emerald-200">
          <BadgeCheck className="w-3 h-3 mr-1" /> Present
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-600 border border-amber-200">
        <AlertCircle className="w-3 h-3 mr-1" /> {status}
      </span>
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Live Attendance</h1>
          <p className="text-slate-500 mt-1">Real-time classroom monitoring view</p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-mono text-blue-600 font-bold min-w-[120px]">
            {mounted ? format(currentTime, 'HH:mm:ss') : '--:--:--'}
          </div>
          <div className="text-sm text-slate-500">
            {mounted ? format(currentTime, 'EEEE, MMMM do yyyy') : 'Loading...'}
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card className="border-none shadow-sm bg-white">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-500">
              Total Present Today
            </CardTitle>
            <Users className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-slate-900">{totalPresent}</div>
            <p className="text-xs text-slate-400 mt-1">Unique students scanned</p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-sm bg-white md:col-span-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Clock className="w-24 h-24" />
          </div>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 relative z-10">
            <CardTitle className="text-sm font-medium text-slate-500">
              Latest Scan
            </CardTitle>
            <BadgeCheck className="h-4 w-4 text-emerald-500" />
          </CardHeader>
          <CardContent className="relative z-10">
            {lastScanned ? (
              <div className="flex items-center space-x-4">
                <div className="h-12 w-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xl">
                  {lastScanned.student_name.charAt(0)}
                </div>
                <div>
                  <div className="text-2xl font-bold text-slate-900">{lastScanned.student_name}</div>
                  <p className="text-sm text-slate-500">
                    ID: {lastScanned.student_id} • Scanned at {format(new Date(lastScanned.scan_time), 'hh:mm a')}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-slate-400 italic py-3">Waiting for scans...</div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <div className="p-1">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="border-b-slate-100">
                <TableHead className="font-semibold">Student Name</TableHead>
                <TableHead className="font-semibold">Student ID</TableHead>
                <TableHead className="font-semibold">Class</TableHead>
                <TableHead className="font-semibold">Time</TableHead>
                <TableHead className="font-semibold">Device</TableHead>
                <TableHead className="text-right font-semibold">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {records.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                    No attendance records found for today.
                  </TableCell>
                </TableRow>
              ) : (
                records.map((record) => (
                  <TableRow 
                    key={record.id} 
                    className={`transition-colors hover:bg-slate-50 ${
                      lastScanned?.id === record.id ? 'bg-blue-50/50' : ''
                    }`}
                  >
                    <TableCell className="font-medium">{record.student_name}</TableCell>
                    <TableCell className="text-slate-500 font-mono text-sm">{record.student_id}</TableCell>
                    <TableCell className="text-slate-600 text-sm">{record.class_name || '-'}</TableCell>
                    <TableCell className="text-slate-600">
                      {format(new Date(record.scan_time), 'hh:mm:ss a')}
                    </TableCell>
                    <TableCell className="text-slate-500 text-xs">{record.device_id}</TableCell>
                    <TableCell className="text-right">
                      {getStatusBadge(record.status)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
