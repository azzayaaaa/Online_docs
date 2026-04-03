import React, { useEffect, useMemo } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';

const TiptapEditor = ({ docId }) => {
  const storageKey = useMemo(() => `tiptap-doc-${docId}`, [docId]);

  const initialContent = useMemo(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : '';
    } catch {
      return '';
    }
  }, [storageKey]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        history: false,
      }),
      Placeholder.configure({
        placeholder: 'Бичиж эхэлнэ үү...',
        emptyEditorClass: 'is-editor-empty',
      }),
    ],
    content: initialContent,
    editorProps: {
      attributes: {
        class: 'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none min-h-[700px] p-4',
      },
    },
    immediatelyRender: false,
  }, [storageKey]);

  useEffect(() => {
    if (!editor) return;

    const handler = () => {
      try {
        const json = editor.getJSON();
        localStorage.setItem(storageKey, JSON.stringify(json));
      } catch {
      
      }
    };

    editor.on('update', handler);
    return () => {
      editor.off('update', handler);
    };
  }, [editor, storageKey]);

  if (!editor) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-pulse text-gray-400">Уншиж байна...</div>
      </div>
    );
  }

  return (
    <div className="tiptap-container h-full flex flex-col">
      <style>{`

        .tiptap p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: #adb5bd;
          pointer-events: none;
          height: 0;
        }
      `}</style>
      
      <div className="mb-4 flex flex-wrap gap-2 border-b pb-4 sticky top-0 bg-white z-20">
        <button
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={`p-2 rounded hover:bg-gray-100 transition-colors ${editor.isActive('bold') ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-600'}`}
        >
          Bold
        </button>
        <button
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={`p-2 rounded hover:bg-gray-100 transition-colors ${editor.isActive('italic') ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-600'}`}
        >
          Italic
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          className={`p-2 rounded hover:bg-gray-100 transition-colors ${editor.isActive('heading', { level: 1 }) ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-600'}`}
        >
          H1
        </button>
        <button
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          className={`p-2 rounded hover:bg-gray-100 transition-colors ${editor.isActive('heading', { level: 2 }) ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-600'}`}
        >
          H2
        </button>
        <button
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={`p-2 rounded hover:bg-gray-100 transition-colors ${editor.isActive('bulletList') ? 'bg-blue-100 text-blue-600 font-bold' : 'text-gray-600'}`}
        >
          Bullet List
        </button>
        <button
          onClick={() => {
            if(window.confirm("Текстийг устгах уу?")) {
              editor.commands.clearContent();
              try {
                localStorage.removeItem(storageKey);
              } catch {
                
              }
            }
          }}
          className="p-2 rounded text-red-500 hover:bg-red-50 ml-auto"
        >
          Clear
        </button>
      </div>
      <div className="flex-1 bg-white">
        <EditorContent editor={editor} />
      </div>
    </div>
  );
};

export default TiptapEditor;