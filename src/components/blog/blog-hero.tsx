import { SearchBar } from "@/components/blog/search-bar";

export function BlogHero() {
  return (
    <section className="border-b py-16 md:py-24">
      <div className="container mx-auto max-w-4xl px-4">
        <div className="text-center">
          {/* Main Heading */}
          <h1 className="mb-4 font-bold text-4xl tracking-tight md:text-5xl lg:text-6xl">
            Blog
          </h1>

          {/* Description */}
          <p className="mx-auto mb-10 max-w-xl text-lg text-muted-foreground leading-relaxed">
            Latest articles, tutorials, and insights
          </p>

          {/* Search Bar */}
          <div className="mx-auto max-w-xl">
            <SearchBar placeholder="Search articles..." size="lg" />
          </div>
        </div>
      </div>
    </section>
  );
}
