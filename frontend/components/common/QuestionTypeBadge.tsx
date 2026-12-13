"use client";

import React from "react";
import {
  AlignLeft,
  ArrowUpDown,
  Award,
  Calendar,
  CheckSquare,
  ChevronDownSquare,
  FileText,
  Gauge,
  Globe,
  Grid3x3,
  Hash,
  Image as ImageIcon,
  ListChecks,
  Mail,
  MapPin,
  Phone,
  Scale,
  Star,
  ToggleLeft,
  Type,
  Upload,
} from "lucide-react";
import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import type { QuestionType } from "@/types/form";

interface QuestionTypeBadgeProps {
  type: QuestionType;
  number?: number;
  size?: "sm" | "md";
}

export function QuestionTypeIcon({
  type,
  className = "h-3.5 w-3.5",
}: {
  type: QuestionType;
  className?: string;
}) {
  switch (type) {
    case "short_text":
      return <Type className={className} />;
    case "long_text":
      return <AlignLeft className={className} />;
    case "multiple_choice":
      return <CheckSquare className={className} />;
    case "checkbox":
      return <ListChecks className={className} />;
    case "dropdown":
      return <ChevronDownSquare className={className} />;
    case "picture_choice":
      return <ImageIcon className={className} />;
    case "email":
      return <Mail className={className} />;
    case "phone":
      return <Phone className={className} />;
    case "website":
      return <Globe className={className} />;
    case "address":
      return <MapPin className={className} />;
    case "number":
      return <Hash className={className} />;
    case "date":
      return <Calendar className={className} />;
    case "yes_no":
      return <ToggleLeft className={className} />;
    case "rating":
      return <Star className={className} />;
    case "opinion_scale":
      return <Gauge className={className} />;
    case "nps":
      return <Award className={className} />;
    case "ranking":
      return <ArrowUpDown className={className} />;
    case "matrix":
      return <Grid3x3 className={className} />;
    case "file_upload":
      return <Upload className={className} />;
    case "legal":
      return <Scale className={className} />;
    case "statement":
      return <FileText className={className} />;
    default:
      return <Type className={className} />;
  }
}

export function QuestionTypeBadge({
  type,
  number,
  size = "sm",
}: QuestionTypeBadgeProps) {
  const meta = QUESTION_TYPE_MAP[type] || QUESTION_TYPE_MAP.short_text;
  const paddingClass = size === "sm" ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-xs";

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md font-medium ${paddingClass}`}
      style={{
        backgroundColor: meta.bgColor,
        color: meta.textColor,
      }}
    >
      <QuestionTypeIcon type={type} className="h-3.5 w-3.5 shrink-0" />
      {typeof number === "number" && <span>{number}</span>}
    </span>
  );
}
