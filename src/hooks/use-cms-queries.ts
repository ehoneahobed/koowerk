import { useQuery } from "@tanstack/react-query";
import { getCategories } from "@/actions/cms/categories";
import { getMediaList } from "@/actions/cms/media";
import { getTags } from "@/actions/cms/tags";

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const categories = await getCategories();
      return categories;
    },
  });
}

export function useTags() {
  return useQuery({
    queryKey: ["tags"],
    queryFn: async () => {
      const tags = await getTags();
      return tags;
    },
  });
}

export function useMedia(options?: { limit?: number }) {
  return useQuery({
    queryKey: ["media", options],
    queryFn: async () => {
      const result = await getMediaList({ limit: options?.limit ?? 100 });
      return result;
    },
  });
}
