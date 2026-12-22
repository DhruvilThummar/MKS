"use client";

import { useState } from "react";
import type { FaqCategoryDTO } from "@/data/catalog";
import { ChevronDown } from "./icons";

export function FaqAccordion({ categories }: { categories: FaqCategoryDTO[] }) {
  const [openId, setOpenId] = useState<string | null>(
    categories[0]?.items[0]?.id ?? null,
  );

  return (
    <div className="space-y-12">
      {categories.map((category) => (
        <section key={category.id} aria-labelledby={`faq-cat-${category.id}`}>
          <h2
            id={`faq-cat-${category.id}`}
            className="border-b border-border pb-3 font-serif text-2xl sm:text-3xl"
          >
            {category.name}
          </h2>
          <div className="divide-y divide-border border-b border-border">
            {category.items.map((item) => {
              const isOpen = openId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${item.id}`}
                    onClick={() => setOpenId(isOpen ? null : item.id)}
                    className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-text sm:text-base"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`shrink-0 transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div
                      id={`faq-panel-${item.id}`}
                      className="pb-5 pr-2 text-sm leading-7 text-text-muted sm:pr-8"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
