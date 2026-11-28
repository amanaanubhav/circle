import Link from "next/link";

type Props = { categories: { slug: string; name: string }[]; current?: string; label: string };

export function CategoryLinks({ categories, current, label }: Props) {
  const links = [{ slug: undefined, name: "All" }, ...categories];
  return (
    <nav aria-label={label} className="-mb-px overflow-x-auto [scrollbar-width:none]">
      <ul className="flex gap-x-6 whitespace-nowrap">
        {links.map((category) => {
          const active = category.slug === current;
          return (
            <li key={category.slug ?? ""}>
              <Link
                href={category.slug ? `/?category=${category.slug}` : "/"}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center border-b-2 text-small focus-visible:outline-offset-[-2px] ${active ? "border-ruling font-semibold text-ink" : "border-transparent text-ruling hover:border-rule"}`}
              >
                {category.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function CategoryBar({ categories, current }: Omit<Props, "label">) {
  return (
    <div className="border-b border-rule bg-paper">
      <div className="mx-auto max-w-content px-4 md:px-8">
        <CategoryLinks categories={categories} current={current} label="Categories" />
      </div>
    </div>
  );
}
