import React from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import type { ModalHeaderProps } from "./Modal.types";

export const ModalHeader: React.FC<ModalHeaderProps> = ({
  title,
  titleId,
  canClose,
  onHide,
  closeLabel = "Close",
}) => {
  if (!title && !onHide) return null;

  return (
    <div className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 px-6 py-5">
      {title && (
        <h2
          id={titleId}
          className="min-w-0 text-xl font-semibold tracking-tight break-words text-gray-900 dark:text-slate-100"
        >
          {title}
        </h2>
      )}
      {canClose && onHide && (
        <button
          // Never a submit: a Modal often wraps a <form>.
          type="button"
          onClick={onHide}
          // 44 px, in px: the root font is 14 px on phones. The margins keep the
          // header's height and the icon's place.
          className="-my-1 -mr-2.5 ml-auto flex size-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-gray-500 dark:text-slate-400 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-600 dark:hover:text-slate-300 focus-visible:ring-2 focus-visible:ring-primary-blue-light focus:outline-none"
          aria-label={closeLabel}
        >
          <FontAwesomeIcon icon={faXmark} className="text-lg" />
        </button>
      )}
    </div>
  );
};

ModalHeader.displayName = "ModalHeader";
