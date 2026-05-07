'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { format } from 'date-fns';
import { Card, CardHeader } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Download, FileText, BadgeCheck, AlertCircle, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Papa from 'papaparse';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

interface AttendanceHistoryProps {
  initialRecords?: AttendanceRecord[];
  initialDate?: string;
}

export function AttendanceHistory({ 
  initialRecords = [], 
  initialDate = format(new Date(), 'yyyy-MM-dd') 
}: AttendanceHistoryProps) {
  const [records, setRecords] = useState<AttendanceRecord[]>(initialRecords);
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState(initialDate);
  const [loading, setLoading] = useState(false);
  
  const supabase = createClient();

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    
    const startDate = new Date(dateFilter);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(dateFilter);
    endDate.setHours(23, 59, 59, 999);

    const { data, error } = await supabase
      .from('attendance')
      .select('*')
      .gte('scan_time', startDate.toISOString())
      .lte('scan_time', endDate.toISOString())
      .order('scan_time', { ascending: false });

    if (error) {
      console.error('Error fetching history:', error);
      toast.error('Failed to load attendance history');
    } else {
      setRecords(data || []);
    }
    
    setLoading(false);
  }, [dateFilter, supabase]);

  useEffect(() => {
    // Only fetch if date changed from initial or if we're not on initial render
    if (dateFilter !== initialDate || records.length === 0) {
      const timer = setTimeout(() => {
        fetchRecords();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [dateFilter, fetchRecords, initialDate, records.length]);

  const filteredRecords = records.filter(record => {
    const query = searchQuery.toLowerCase();
    return (
      record.student_name.toLowerCase().includes(query) ||
      record.student_id.toLowerCase().includes(query) ||
      record.rfid_uid.toLowerCase().includes(query) ||
      (record.class_name && record.class_name.toLowerCase().includes(query))
    );
  });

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

  const exportCSV = () => {
    if (filteredRecords.length === 0) {
      toast.error('No data to export');
      return;
    }

    const exportData = filteredRecords.map(r => ({
      'Date': format(new Date(r.scan_time), 'yyyy-MM-dd'),
      'Time': format(new Date(r.scan_time), 'HH:mm:ss'),
      'Student Name': r.student_name,
      'Student ID': r.student_id,
      'Class': r.class_name || '-',
      'RFID UID': r.rfid_uid,
      'Device': r.device_id,
      'Status': r.status.toUpperCase()
    }));

    const csv = Papa.unparse(exportData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Attendance_Export_${dateFilter}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success('CSV Exported Successfully');
  };

  const exportPDF = () => {
    if (filteredRecords.length === 0) {
      toast.error('No data to export');
      return;
    }

    const doc = new jsPDF();
    
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text('Attendance Report', 14, 22);
    
    doc.setFontSize(11);
    doc.setTextColor(100, 100, 100);
    doc.text(`Date: ${dateFilter}`, 14, 30);
    doc.text(`Total Records: ${filteredRecords.length}`, 14, 36);

    const tableData = filteredRecords.map(r => [
      format(new Date(r.scan_time), 'HH:mm:ss'),
      r.student_name,
      r.student_id,
      r.class_name || '-',
      r.device_id,
      r.status.toUpperCase()
    ]);

    autoTable(doc, {
      startY: 45,
      head: [['Time', 'Student Name', 'Student ID', 'Class', 'Device', 'Status']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235] }, 
      styles: { fontSize: 10, cellPadding: 4 },
      alternateRowStyles: { fillColor: [248, 250, 252] }
    });

    doc.save(`Attendance_Report_${dateFilter}.pdf`);
    toast.success('PDF Exported Successfully');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Attendance History</h1>
          <p className="text-slate-500 mt-1">Review and export past attendance records</p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="border-slate-200" onClick={exportCSV}>
            <Download className="w-4 h-4 mr-2" /> CSV
          </Button>
          <Button variant="outline" className="border-slate-200" onClick={exportPDF}>
            <FileText className="w-4 h-4 mr-2" /> PDF
          </Button>
        </div>
      </div>

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <CardHeader className="pb-3 border-b border-slate-50">
          <div className="flex flex-col md:flex-row gap-4 justify-between">
            <div className="relative max-w-sm flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search by name, ID or RFID..."
                className="pl-9 bg-slate-50 border-slate-200"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            
            <div className="flex items-center gap-2 bg-slate-50 p-1 rounded-lg border border-slate-200">
              <Calendar className="h-4 w-4 text-slate-400 ml-2" />
              <Input
                type="date"
                className="border-none bg-transparent focus-visible:ring-0 w-40"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </div>
        </CardHeader>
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
              {loading ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-4 h-4 rounded-full bg-blue-500 animate-pulse"></div>
                      <div className="w-4 h-4 rounded-full bg-blue-500 animate-pulse delay-75"></div>
                      <div className="w-4 h-4 rounded-full bg-blue-500 animate-pulse delay-150"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredRecords.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-32 text-center text-slate-500">
                    No attendance records found for this date.
                  </TableCell>
                </TableRow>
              ) : (
                filteredRecords.map((record) => (
                  <TableRow key={record.id} className="transition-colors hover:bg-slate-50">
                    <TableCell className="font-medium text-slate-900">{record.student_name}</TableCell>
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
