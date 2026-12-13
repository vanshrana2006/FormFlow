"use client";

import React, { useState } from "react";
import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FilePlus2,
  GripVertical,
  HeartHandshake,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { QuestionTypeBadge } from "@/components/common/QuestionTypeBadge";
import type { FormPage, Question } from "@/types/form";

interface SortableQuestionRowProps {
  question: Question;
  index: number;
  totalCount: number;
  selected: boolean;
  onSelect: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function SortableQuestionRow({
  question,
  index,
  totalCount,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: SortableQuestionRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.55 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group flex items-center gap-1.5 rounded-[4px] px-2 py-2 text-left transition ${
        selected
          ? "bg-[#15151B] ring-1 ring-[#D4FF00]/60"
          : "hover:bg-white/[0.04]"
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder question ${index + 1}`}
        className="touch-none cursor-grab rounded p-1 text-[#64656F] opacity-75 transition hover:bg-white/[0.08] hover:text-[#F4F3EE] group-hover:opacity-100 active:cursor-grabbing"
      >
        <GripVertical className="h-3.5 w-3.5" />
      </button>

      <button
        type="button"
        onClick={onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <QuestionTypeBadge type={question.type} number={index + 1} />
        <span className="truncate text-[13px] font-medium text-[#F4F3EE]">
          {question.title || "Untitled question"}
        </span>
      </button>

      <div className="flex shrink-0 items-center gap-0.5 opacity-100 transition lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMoveUp();
          }}
          disabled={index === 0}
          title="Move question up"
          aria-label={`Move question ${index + 1} up`}
          className="rounded p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE] disabled:opacity-25 lg:hidden"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onMoveDown();
          }}
          disabled={index >= totalCount - 1}
          title="Move question down"
          aria-label={`Move question ${index + 1} down`}
          className="rounded p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE] disabled:opacity-25 lg:hidden"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          title="Duplicate question"
          aria-label={`Duplicate question ${index + 1}`}
          className="rounded p-1.5 sm:p-1 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
        >
          <Copy className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          title="Delete question"
          aria-label={`Delete question ${index + 1}`}
          className="rounded p-1.5 sm:p-1 text-[#8E9099] hover:bg-[#FF3D00]/20 hover:text-[#FF6B47]"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

interface BuilderLeftPanelProps {
  pages?: FormPage[];
  questions: Question[];
  selectedId: string | "welcome" | "ending" | null;
  welcomeEnabled?: boolean;
  onSelectQuestion: (id: string) => void;
  onSelectWelcome?: () => void;
  onSelectEnding: () => void;
  onOpenAddContent: (pageId?: string) => void;
  onAddPage?: () => void;
  onRenamePage?: (pageId: string, title: string) => void;
  onDeletePage?: (pageId: string) => void;
  onReorder: (orderedIds: string[]) => void;
  onDuplicateQuestion: (question: Question) => void;
  onDeleteQuestion: (question: Question) => void;
}

export function BuilderLeftPanel({
  pages = [],
  questions,
  selectedId,
  welcomeEnabled = false,
  onSelectQuestion,
  onSelectWelcome,
  onSelectEnding,
  onOpenAddContent,
  onAddPage,
  onRenamePage,
  onDeletePage,
  onReorder,
  onDuplicateQuestion,
  onDeleteQuestion,
}: BuilderLeftPanelProps) {
  const [editingPageId, setEditingPageId] = useState<string | null>(null);
  const [pageDraftTitle, setPageDraftTitle] = useState("");

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = questions.findIndex((q) => q.id === active.id);
    const newIndex = questions.findIndex((q) => q.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    const reordered = arrayMove(questions, oldIndex, newIndex);
    onReorder(reordered.map((q) => q.id));
  };

  const handleStepMove = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= questions.length) return;
    const reordered = arrayMove(questions, index, targetIdx);
    onReorder(reordered.map((q) => q.id));
  };

  const sortedPages = [...pages].sort((a, b) => a.position - b.position);
  const hasMultiplePages = sortedPages.length > 1;
  const globalIndexById = new Map(questions.map((q, i) => [q.id, i]));

  return (
    <aside className="flex h-full w-full lg:w-60 xl:w-68 shrink-0 flex-col border-r border-white/[0.09] bg-[#08080A]">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.09] px-4 py-3">
        <span className="font-mono-tech text-[10px] font-medium uppercase tracking-[0.16em] text-[#8E9099]">
          Form Outline
        </span>
        <div className="flex items-center gap-1">
          {onAddPage && (
            <button
              type="button"
              onClick={onAddPage}
              aria-label="Add page"
              title="Add page"
              className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-white/[0.12] bg-[#0F0F13] text-[#CBD5E1] transition hover:border-white/30 hover:text-[#F4F3EE]"
            >
              <FilePlus2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenAddContent()}
            aria-label="Add content"
            title="Add content"
            className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-transparent bg-[#F4F3EE] text-[#08080A] transition hover:bg-[#D4FF00]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Welcome Screen entry */}
      {onSelectWelcome && (
        <div className="border-b border-white/[0.08] px-2.5 py-2">
          <button
            type="button"
            onClick={onSelectWelcome}
            className={`flex w-full items-center justify-between rounded-[4px] px-2.5 py-2 text-left text-[13px] font-medium transition ${
              selectedId === "welcome"
                ? "bg-[#15151B] text-[#F4F3EE] ring-1 ring-[#D4FF00]/60"
                : "text-[#CBD5E1] hover:bg-white/[0.04] hover:text-[#F4F3EE]"
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border border-[#2B59FF]/35 bg-[#2B59FF]/15 text-[#2B59FF]">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">Welcome screen</span>
            </span>
            <span
              className={`font-mono-tech rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium uppercase ${
                welcomeEnabled
                  ? "bg-[#00C47D]/20 text-[#00C47D]"
                  : "bg-[#15151B] text-[#7A7B86]"
              }`}
            >
              {welcomeEnabled ? "On" : "Off"}
            </span>
          </button>
        </div>
      )}

      {/* Questions list (grouped by page when > 1 page) */}
      <div className="flex-1 overflow-y-auto p-2.5">
        {questions.length === 0 ? (
          <div className="rounded-[4px] border border-dashed border-white/[0.15] p-4 text-center">
            <p className="text-xs text-[#8E9099]">No questions yet.</p>
            <button
              type="button"
              onClick={() => onOpenAddContent()}
              className="mt-2 text-xs font-medium text-[#D4FF00] hover:underline"
            >
              + Add first question
            </button>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={questions.map((q) => q.id)}
              strategy={verticalListSortingStrategy}
            >
              {hasMultiplePages ? (
                <div className="space-y-4">
                  {sortedPages.map((page) => {
                    const pageQuestions = questions.filter(
                      (q) =>
                        q.page_id === page.id ||
                        (!q.page_id && page.position === 0)
                    );
                    return (
                      <div key={page.id} className="space-y-1">
                        <div className="flex items-center justify-between px-1.5 py-1">
                          {editingPageId === page.id ? (
                            <input
                              type="text"
                              autoFocus
                              value={pageDraftTitle}
                              onChange={(e) => setPageDraftTitle(e.target.value)}
                              onBlur={() => {
                                if (onRenamePage && pageDraftTitle.trim()) {
                                  onRenamePage(page.id, pageDraftTitle.trim());
                                }
                                setEditingPageId(null);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  if (onRenamePage && pageDraftTitle.trim()) {
                                    onRenamePage(page.id, pageDraftTitle.trim());
                                  }
                                  setEditingPageId(null);
                                } else if (e.key === "Escape") {
                                  setEditingPageId(null);
                                }
                              }}
                              className="w-full rounded-[3px] border border-[#D4FF00] bg-[#0F0F13] px-1.5 py-0.5 text-xs font-semibold text-[#F4F3EE] outline-none"
                            />
                          ) : (
                            <button
                              type="button"
                              onDoubleClick={() => {
                                setEditingPageId(page.id);
                                setPageDraftTitle(page.title);
                              }}
                              title="Double-click to rename page"
                              className="font-mono-tech truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#8E9099] hover:text-[#F4F3EE]"
                            >
                              {page.title}
                            </button>
                          )}
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onOpenAddContent(page.id)}
                              title={`Add question to ${page.title}`}
                              className="rounded p-0.5 text-[#8E9099] hover:bg-white/[0.08] hover:text-[#F4F3EE]"
                            >
                              <Plus className="h-3 w-3" />
                            </button>
                            {onDeletePage && sortedPages.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onDeletePage(page.id)}
                                title={`Delete ${page.title}`}
                                className="rounded p-0.5 text-[#8E9099] hover:bg-[#FF3D00]/20 hover:text-[#FF6B47]"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                        {pageQuestions.length === 0 ? (
                          <p className="px-2 py-1.5 text-[11px] text-[#64748B]">
                            Empty page
                          </p>
                        ) : (
                          pageQuestions.map((question) => {
                            const gIdx = globalIndexById.get(question.id) ?? 0;
                            return (
                              <SortableQuestionRow
                                key={question.id}
                                question={question}
                                index={gIdx}
                                totalCount={questions.length}
                                selected={selectedId === question.id}
                                onSelect={() => onSelectQuestion(question.id)}
                                onMoveUp={() => handleStepMove(gIdx, -1)}
                                onMoveDown={() => handleStepMove(gIdx, 1)}
                                onDuplicate={() => onDuplicateQuestion(question)}
                                onDelete={() => onDeleteQuestion(question)}
                              />
                            );
                          })
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-1">
                  {questions.map((question, idx) => (
                    <SortableQuestionRow
                      key={question.id}
                      question={question}
                      index={idx}
                      totalCount={questions.length}
                      selected={selectedId === question.id}
                      onSelect={() => onSelectQuestion(question.id)}
                      onMoveUp={() => handleStepMove(idx, -1)}
                      onMoveDown={() => handleStepMove(idx, 1)}
                      onDuplicate={() => onDuplicateQuestion(question)}
                      onDelete={() => onDeleteQuestion(question)}
                    />
                  ))}
                </div>
              )}
            </SortableContext>
          </DndContext>
        )}

        <button
          type="button"
          onClick={() => onOpenAddContent()}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-[4px] border border-dashed border-white/[0.16] px-3 py-2 text-xs font-medium text-[#CBD5E1] transition hover:border-[#D4FF00]/60 hover:bg-white/[0.04] hover:text-[#D4FF00]"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add content</span>
        </button>
      </div>

      {/* Endings section */}
      <div className="border-t border-white/[0.08] p-2.5">
        <div className="font-mono-tech px-2 pb-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-[#64656F]">
          Endings
        </div>
        <button
          type="button"
          onClick={onSelectEnding}
          className={`flex w-full items-center gap-2.5 rounded-[4px] px-2.5 py-2 text-left text-[13px] font-medium transition ${
            selectedId === "ending"
              ? "bg-[#15151B] text-[#F4F3EE] ring-1 ring-[#D4FF00]/60"
              : "text-[#CBD5E1] hover:bg-white/[0.04] hover:text-[#F4F3EE]"
          }`}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[3px] border border-[#00C47D]/35 bg-[#00C47D]/15 text-[#00C47D]">
            <HeartHandshake className="h-3.5 w-3.5" />
          </span>
          <span className="truncate">Thank you screen</span>
        </button>
      </div>
    </aside>
  );
}
