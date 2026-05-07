'use client';

import { useCallback, useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import { UserPlus, Search, Trash2, Edit2, CreditCard, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';

type Student = {
  id: string;
  student_id: string;
  full_name: string;
  rfid_uid: string;
  class_name: string;
};

interface StudentManagerProps {
  initialStudents?: Student[];
}

export function StudentManager({ initialStudents = [] }: StudentManagerProps) {
  const [students, setStudents] = useState<Student[]>(initialStudents);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  
  // Form State
  const [formData, setFormData] = useState({
    student_id: '',
    full_name: '',
    rfid_uid: '',
    class_name: ''
  });

  const supabase = createClient();

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('students')
      .select('*')
      .order('full_name', { ascending: true });

    if (error) {
      console.error('Error fetching students:', error);
      toast.error('Failed to load students');
    } else {
      setStudents(data || []);
    }
    setLoading(false);
  }, [supabase]);

  // If we have initial students, we don't necessarily need to fetch immediately
  // but if the list was empty, maybe we should
  useEffect(() => {
    if (initialStudents.length === 0) {
      const timer = setTimeout(() => {
        fetchStudents();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [fetchStudents, initialStudents.length]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.student_id || !formData.full_name || !formData.rfid_uid) {
      toast.error('Please fill in all required fields');
      return;
    }

    const { error } = await supabase
      .from('students')
      .insert([formData]);

    if (error) {
      console.error('Error adding student:', error);
      if (error.code === '23505') {
        toast.error('Student ID or RFID UID already exists');
      } else {
        toast.error('Failed to add student');
      }
    } else {
      toast.success('Student added successfully');
      setIsAddOpen(false);
      setFormData({ student_id: '', full_name: '', rfid_uid: '', class_name: '' });
      fetchStudents();
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (!confirm('Are you sure you want to delete this student?')) return;

    const { error } = await supabase
      .from('students')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting student:', error);
      toast.error('Failed to delete student');
    } else {
      toast.success('Student deleted');
      fetchStudents();
    }
  };

  const filteredStudents = students.filter(s => 
    s.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.student_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.rfid_uid.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (s.class_name && s.class_name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Student Manager</h1>
          <p className="text-slate-500 mt-1">Register and manage students and their RFID cards</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="bg-blue-600 hover:bg-blue-700">
              <UserPlus className="w-4 h-4 mr-2" /> Add Student
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Student</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleAddStudent} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="full_name">Full Name *</Label>
                <Input 
                  id="full_name" 
                  value={formData.full_name}
                  onChange={e => setFormData({...formData, full_name: e.target.value})}
                  placeholder="e.g. John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="student_id">Student ID / Roll No *</Label>
                <Input 
                  id="student_id" 
                  value={formData.student_id}
                  onChange={e => setFormData({...formData, student_id: e.target.value})}
                  placeholder="e.g. STU001"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="rfid_uid">RFID UID *</Label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input 
                    id="rfid_uid" 
                    className="pl-9"
                    value={formData.rfid_uid}
                    onChange={e => setFormData({...formData, rfid_uid: e.target.value})}
                    placeholder="e.g. A1B2C3D4"
                  />
                </div>
                <p className="text-[10px] text-slate-400">Unique ID of the RFID card</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="class_name">Class / Group</Label>
                <div className="relative">
                  <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input 
                    id="class_name" 
                    className="pl-9"
                    value={formData.class_name}
                    onChange={e => setFormData({...formData, class_name: e.target.value})}
                    placeholder="e.g. Grade 10-A"
                  />
                </div>
              </div>
              <DialogFooter className="pt-4">
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">Save Student</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-none shadow-sm bg-white overflow-hidden">
        <CardHeader className="pb-3">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search students..."
              className="pl-9 bg-slate-50 border-slate-200"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-1">
          <Table>
            <TableHeader className="bg-slate-50/50">
              <TableRow className="border-b-slate-100">
                <TableHead className="font-semibold">Student Name</TableHead>
                <TableHead className="font-semibold">Student ID</TableHead>
                <TableHead className="font-semibold">RFID UID</TableHead>
                <TableHead className="font-semibold">Class</TableHead>
                <TableHead className="text-right font-semibold">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                    <div className="flex items-center justify-center space-x-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse"></div>
                      <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse delay-75"></div>
                      <div className="w-3 h-3 rounded-full bg-blue-500 animate-pulse delay-150"></div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : filteredStudents.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-slate-500">
                    No students found. Add one to get started!
                  </TableCell>
                </TableRow>
              ) : (
                filteredStudents.map((student) => (
                  <TableRow key={student.id} className="transition-colors hover:bg-slate-50 group">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xs">
                          {student.full_name.charAt(0)}
                        </div>
                        <span className="font-medium text-slate-900">{student.full_name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-slate-500 font-mono text-sm">{student.student_id}</TableCell>
                    <TableCell className="text-slate-500 font-mono text-xs">
                      <span className="bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                        {student.rfid_uid}
                      </span>
                    </TableCell>
                    <TableCell className="text-slate-600 italic text-sm">{student.class_name || '-'}</TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-blue-600">
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-slate-400 hover:text-red-600"
                          onClick={() => handleDeleteStudent(student.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
