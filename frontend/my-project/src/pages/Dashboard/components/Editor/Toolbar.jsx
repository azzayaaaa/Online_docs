import React, { useRef } from 'react';
import {
  Bold, Italic, Underline as UnderlineIcon, List, ListOrdered, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Code, Quote, 
  Table as TableIcon, Undo, Redo, Printer, SpellCheck, 
  Brush, ChevronDown, Minus, Plus, Highlighter, 
  Link2, Image, Outdent, Indent, Search, Type, Baseline,
  MoreVertical, CheckSquare, HelpCircle
} from 'lucide-react';

const Toolbar = ({ editor, isEditable = true }) => {
  if (!editor) return null;

  const Separator = () => <div className="w-[1px] h-6 bg-gray-200 mx-1.5" />;

  const fileInputRef = useRef(null);

  const toggleLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL холбоос оруулах:', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const addImageUrl = () => {
    const url = window.prompt('Зургийн URL оруулах:');
    if (url) {
      editor.chain().focus().setImage({ src: url, alt: '' }).run();
    }
  };

  const addImageFile = async (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const src = reader.result;
      if (typeof src === 'string') {
        editor.chain().focus().setImage({ src, alt: file.name }).run();
      }
    };
    reader.readAsDataURL(file);
  };

  const onFileInputChange = (event) => {
    const file = event.target.files && event.target.files[0];
    if (file) addImageFile(file);
    event.target.value = '';
  };


  return (
    <div className={`flex items-center p-1 bg-[#edf2fa] rounded-full mx-4 my-2 border border-gray-200 overflow-x-auto no-scrollbar sticky top-0 z-20 shadow-sm transition-all ${!isEditable ? 'opacity-50 pointer-events-none' : ''}`}>
      
      <div className="flex items-center gap-0.5 ml-1">
        <button className="p-2 hover:bg-gray-200 rounded-full text-gray-600 transition-colors"><Search size={18} /></button>
        <button onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} className="p-2 hover:bg-gray-200 rounded-full text-gray-600 disabled:opacity-30"><Undo size={18} /></button>
        <button onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} className="p-2 hover:bg-gray-200 rounded-full text-gray-600 disabled:opacity-30"><Redo size={18} /></button>
        <button onClick={() => window.print()} className="p-2 hover:bg-gray-200 rounded-full text-gray-600"><Printer size={18} /></button>
        <button className="p-2 hover:bg-gray-200 rounded-full text-gray-600"><SpellCheck size={18} /></button>
        <button className="p-2 hover:bg-gray-200 rounded-full text-gray-600"><Brush size={18} /></button>
      </div>

      <Separator />

      <div className="flex items-center px-2 hover:bg-gray-200 rounded-lg cursor-pointer h-8 group">
        <span className="text-xs font-semibold text-gray-700">100%</span>
        <ChevronDown size={14} className="ml-1 text-gray-500" />
      </div>

      <Separator />

      <button className="flex items-center px-3 py-1 hover:bg-gray-200 rounded-lg cursor-pointer min-w-[110px] justify-between h-8 transition-colors">
        <span className="text-xs font-semibold text-gray-700 truncate">Normal text</span>
        <ChevronDown size={14} className="text-gray-500" />
      </button>

      <Separator />

      <button className="flex items-center px-3 py-1 hover:bg-gray-200 rounded-lg cursor-pointer min-w-[90px] justify-between h-8 transition-colors">
        <span className="text-xs font-semibold text-gray-700">Arial</span>
        <ChevronDown size={14} className="text-gray-500" />
      </button>

      <Separator />

      <div className="flex items-center gap-1 px-1">
        <button onClick={() => {}} className="p-1 hover:bg-gray-200 rounded text-gray-600"><Minus size={14} /></button>
        <div className="border border-gray-300 rounded px-2 py-0.5 bg-white text-[11px] w-9 text-center font-bold text-gray-700">11</div>
        <button onClick={() => {}} className="p-1 hover:bg-gray-200 rounded text-gray-600"><Plus size={14} /></button>
      </div>

      <Separator />

      <div className="flex items-center gap-0.5">
        <button 
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive('bold') ? 'bg-[#d3e3fd] text-[#041e49]' : 'hover:bg-gray-200 text-gray-600'}`}
        >
          <Bold size={18} />
        </button>
        <button 
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive('italic') ? 'bg-[#d3e3fd] text-[#041e49]' : 'hover:bg-gray-200 text-gray-600'}`}
        >
          <Italic size={18} />
        </button>
        <button 
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive('underline') ? 'bg-[#d3e3fd] text-[#041e49]' : 'hover:bg-gray-200 text-gray-600'}`}
        >
          <UnderlineIcon size={18} />
        </button>

        <div className="relative flex items-center p-2 hover:bg-gray-200 rounded-lg cursor-pointer group transition-colors">
          <Baseline size={18} className="text-gray-700" />
          <div className="absolute bottom-1.5 left-2 right-2 h-1 rounded-full" style={{ backgroundColor: editor.getAttributes('textStyle').color || '#000000' }} />
          <input
            type="color"
            onInput={(e) => editor.chain().focus().setColor(e.target.value).run()}
            className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
          />
        </div>

        <button className="p-2 hover:bg-gray-200 rounded-lg text-gray-600 flex flex-col items-center relative">
          <Highlighter size={18} />
          <div className="h-1 w-4 bg-yellow-400 rounded-full absolute bottom-1.5" />
        </button>
      </div>

      <Separator />

      <div className="flex items-center gap-0.5">
        <button onClick={toggleLink} className={`p-2 rounded-lg ${editor.isActive('link') ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}><Link2 size={18} /></button>
        <button onClick={addImageUrl} className="p-2 hover:bg-gray-200 rounded-lg text-gray-600"><Image size={18} /></button>
        <button onClick={() => fileInputRef.current?.click()} className="p-2 hover:bg-gray-200 rounded-lg text-gray-600" title="Зургийн файлаар оруулах"><Image size={18} /><span className="sr-only">File</span></button>
        <input type="file" accept="image/*" ref={fileInputRef} onChange={onFileInputChange} className="hidden" />
        <button 
          onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
          className="p-2 hover:bg-gray-200 rounded-lg text-gray-600 transition-all"
        >
          <TableIcon size={18} />
        </button>
      </div>

      <Separator />

      <div className="flex items-center gap-0.5">
        <button 
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive({ textAlign: 'left' }) ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}
        >
          <AlignLeft size={18} />
        </button>
        <button 
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive({ textAlign: 'center' }) ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}
        >
          <AlignCenter size={18} />
        </button>
        <button 
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive({ textAlign: 'right' }) ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}
        >
          <AlignRight size={18} />
        </button>
        <button 
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          className={`p-2 rounded-lg transition-all ${editor.isActive({ textAlign: 'justify' }) ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}
        >
          <AlignJustify size={18} />
        </button>
      </div>

      <Separator />

      <div className="flex items-center gap-0.5 mr-1">
        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={`p-2 rounded-lg ${editor.isActive('bulletList') ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}><List size={18} /></button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={`p-2 rounded-lg ${editor.isActive('orderedList') ? 'bg-[#d3e3fd]' : 'hover:bg-gray-200'}`}><ListOrdered size={18} /></button>
        <button onClick={() => editor.chain().focus().sinkListItem('listItem').run()} className="p-2 hover:bg-gray-200 rounded-lg text-gray-600"><Indent size={18} /></button>
        <button onClick={() => editor.chain().focus().liftListItem('listItem').run()} className="p-2 hover:bg-gray-200 rounded-lg text-gray-600"><Outdent size={18} /></button>
        <button className="p-2 hover:bg-gray-200 rounded-lg text-gray-600"><MoreVertical size={18} /></button>
      </div>
    </div>
  );
};

export default Toolbar;