import { useEffect, useRef } from 'react';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { CharacterCount, Placeholder } from '@tiptap/extensions';
import { Bold, Heading1, Heading2, Heading3, Italic, List, ListOrdered, Pilcrow, Quote, Redo2, Strikethrough, Underline, Undo2 } from 'lucide-react';
import { LIMITS, cx } from '../utils/helpers';

const extensions = [
  StarterKit.configure({ heading: { levels: [1, 2, 3] }, link: { openOnClick: false, defaultProtocol: 'https' } }),
  Placeholder.configure({ placeholder: 'Start writing' }),
  CharacterCount.configure({ limit: LIMITS.content }),
];

const TOOLS = [
  [
    { id: 'paragraph', label: 'Paragraph', icon: Pilcrow, run: (chain) => chain.setParagraph() },
    { id: 'h1', label: 'Heading 1', icon: Heading1, run: (chain) => chain.toggleHeading({ level: 1 }) },
    { id: 'h2', label: 'Heading 2', icon: Heading2, run: (chain) => chain.toggleHeading({ level: 2 }) },
    { id: 'h3', label: 'Heading 3', icon: Heading3, run: (chain) => chain.toggleHeading({ level: 3 }) },
  ],
  [
    { id: 'bold', label: 'Bold', icon: Bold, run: (chain) => chain.toggleBold() },
    { id: 'italic', label: 'Italic', icon: Italic, run: (chain) => chain.toggleItalic() },
    { id: 'underline', label: 'Underline', icon: Underline, run: (chain) => chain.toggleUnderline() },
    { id: 'strike', label: 'Strikethrough', icon: Strikethrough, run: (chain) => chain.toggleStrike() },
  ],
  [
    { id: 'bulletList', label: 'Bullet list', icon: List, run: (chain) => chain.toggleBulletList() },
    { id: 'orderedList', label: 'Numbered list', icon: ListOrdered, run: (chain) => chain.toggleOrderedList() },
    { id: 'blockquote', label: 'Quote', icon: Quote, run: (chain) => chain.toggleBlockquote() },
  ],
  [
    { id: 'undo', label: 'Undo', icon: Undo2, run: (chain) => chain.undo() },
    { id: 'redo', label: 'Redo', icon: Redo2, run: (chain) => chain.redo() },
  ],
];

const readState = ({ editor }) => ({
  paragraph: editor.isActive('paragraph') && !editor.isActive('listItem') && !editor.isActive('blockquote'),
  h1: editor.isActive('heading', { level: 1 }),
  h2: editor.isActive('heading', { level: 2 }),
  h3: editor.isActive('heading', { level: 3 }),
  bold: editor.isActive('bold'),
  italic: editor.isActive('italic'),
  underline: editor.isActive('underline'),
  strike: editor.isActive('strike'),
  bulletList: editor.isActive('bulletList'),
  orderedList: editor.isActive('orderedList'),
  blockquote: editor.isActive('blockquote'),
  canUndo: editor.can().undo(),
  canRedo: editor.can().redo(),
  full: editor.storage.characterCount.characters() >= LIMITS.content,
});

function Toolbar({ editor }) {
  const state = useEditorState({ editor, selector: readState });
  return (
    <div role="toolbar" aria-label="Formatting" className="mx-5 flex flex-wrap gap-x-2 gap-y-0.5 border-y border-line py-1.5">
      {TOOLS.map((group, index) => (
        <div key={index} className="flex">
          {group.map(({ id, label, icon: Icon, run }) => (
            <button
              key={id}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={id in state ? state[id] : undefined}
              disabled={(id === 'undo' && !state.canUndo) || (id === 'redo' && !state.canRedo)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => run(editor.chain().focus()).run()}
              className={cx('grid h-8 w-[30px] place-items-center rounded-lg transition-colors disabled:opacity-35', state[id] ? 'bg-brand-soft text-brand-ink' : 'hover:bg-field')}
            >
              <Icon className="size-[17px]" />
            </button>
          ))}
        </div>
      ))}
      {state.full && <p role="alert" className="w-full pt-1 text-xs text-danger">This note is full. Continue in a new one.</p>}
    </div>
  );
}

export default function RichTextEditor({ content, onChange, readOnly }) {
  const lastContent = useRef(content);
  const editor = useEditor({
    extensions,
    content,
    editable: !readOnly,
    editorProps: { attributes: { 'aria-label': 'Note', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: current }) => {
      const html = current.isEmpty ? '' : current.getHTML();
      if (html === lastContent.current) return;
      lastContent.current = html;
      onChange(html, current.getText({ blockSeparator: '\n' }));
    },
  });

  // Content changed from outside (edited on another device, then refreshed).
  useEffect(() => {
    if (!editor || content === lastContent.current) return;
    lastContent.current = content;
    editor.commands.setContent(content, { emitUpdate: false });
  }, [editor, content]);

  useEffect(() => editor?.setEditable(!readOnly, false), [editor, readOnly]);

  if (!editor) return null;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!readOnly && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="scroll-thin min-h-0 flex-1 cursor-text overflow-y-auto px-5 py-4 [&>div]:min-h-full" />
    </div>
  );
}
