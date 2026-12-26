// Pieces shared by the form builder page and its settings panel.
import { AlignLeft, AtSign, Calendar, ChevronDown, CircleDot, Hash, Layers, Link2, ListChecks, PencilRuler, Phone, SquareCheck, Type, Users } from "lucide-react";
import type { ReactNode } from "react";
import type { FieldType, Loc } from "../../../src/lib/form-schema";

/** The language being edited in the builder. */
export type Lang = "en" | "pl";

export const ICON: Record<FieldType | "section", ReactNode> = {
  text: <Type size={16} />, textarea: <AlignLeft size={16} />, email: <AtSign size={16} />, phone: <Phone size={16} />, url: <Link2 size={16} />,
  number: <Hash size={16} />, date: <Calendar size={16} />, select: <ChevronDown size={16} />, radio: <CircleDot size={16} />, checkboxes: <ListChecks size={16} />,
  consent: <SquareCheck size={16} />, membershipType: <Users size={16} />, content: <PencilRuler size={16} />, section: <Layers size={16} />,
};
/** Text in the language being edited; Polish falls back to English until it is translated. */
export const pick = (l: Loc | undefined, lang: Lang) => (l ? (lang === "pl" && l.pl.trim() ? l.pl : l.en) : "");

