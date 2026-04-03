import React from 'react';
import { 
  FileText, 
  Table as Spreadsheet, 
  Presentation, 
  Video, 
  Settings, 
  HelpCircle,
  FileBarChart2,
  HardDrive
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const menuItems = [
    { icon: <FileText size={22} className="text-blue-600" />, label: 'Docs' },
    { icon: <Spreadsheet size={22} className="text-green-600" />, label: 'Sheets' },
    { icon: <Presentation size={22} className="text-yellow-600" />, label: 'Slides' },
    { icon: <Video size={22} className="text-purple-600" />, label: 'Vids' },
    { icon: <FileBarChart2 size={22} className="text-indigo-600" />, label: 'Forms' },
  ];

  return (
    <>
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/30 z-[100] transition-opacity" 
          onClick={onClose} 
        />
      )}
      
      <div className={`fixed inset-y-0 left-0 w-72 bg-white z-[101] transform transition-transform duration-300 ease-in-out shadow-2xl flex flex-col ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        
        <div className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-8 h-10 bg-blue-600 rounded-sm flex items-center justify-center">
                <div className="w-5 h-6 border-2 border-white/30" />
            </div>
            <span className="text-xl text-gray-600">Google <span className="font-medium text-gray-900">Docs</span></span>
          </div>

          <nav className="space-y-0.5">
            {menuItems.map((item) => (
              <button 
                key={item.label} 
                className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-100 rounded-r-full text-sm font-medium text-gray-700 transition-colors"
              >
                {item.icon} 
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="my-4 border-t border-gray-200" />

          <nav className="space-y-0.5 text-gray-600">
            <button className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-100 rounded-r-full text-sm font-medium transition-colors">
              <Settings size={22} /> 
              <span>Settings</span>
            </button>
            <button className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-100 rounded-r-full text-sm font-medium transition-colors">
              <HelpCircle size={22} /> 
              <span>Help & Feedback</span>
            </button>
          </nav>

          <div className="my-4 border-t border-gray-200" />

          <nav className="text-gray-600">
            <button className="w-full flex items-center gap-4 px-4 py-3 hover:bg-gray-100 rounded-r-full text-sm font-medium transition-colors text-blue-600 bg-blue-50">
              <HardDrive size={22} className="text-blue-600" /> 
              <span>Drive</span>
            </button>
          </nav>
        </div>

        <div className="mt-auto p-6 border-t border-gray-100">
            <div className="flex gap-4 text-xs text-gray-500 font-medium">
                <a href="#" className="hover:underline">Privacy Policy</a>
                <span>•</span>
                <a href="#" className="hover:underline">Terms of Service</a>
            </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;