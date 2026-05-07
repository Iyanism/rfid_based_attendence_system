import Link from 'next/link';
import { Activity, Clock, History, Users } from 'lucide-react';

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60">
      <div className="container mx-auto flex h-16 items-center px-4">
        <div className="flex gap-2 items-center mr-8">
          <div className="bg-blue-600 p-2 rounded-lg">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900">
            RFID Attend
          </span>
        </div>
        
        <div className="flex items-center space-x-6 text-sm font-medium">
          <Link
            href="/"
            className="flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
          >
            <Clock className="h-4 w-4" />
            Live View
          </Link>
          <Link
            href="/history"
            className="flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
          >
            <History className="h-4 w-4" />
            History
          </Link>
          <Link
            href="/students"
            className="flex items-center gap-2 text-slate-600 hover:text-blue-600 transition-colors"
          >
            <Users className="h-4 w-4" />
            Students
          </Link>
        </div>
      </div>
    </nav>
  );
}
