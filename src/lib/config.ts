type SiteConfig = {
  name: string;
  description: string;
  url: string;
  authors: { name: string; url: string }[];
  og: string;
  themeColors: {
    light: string;
    dark: string;
  };
};

export const siteConfig: SiteConfig = {
  name: "Xpresaas",
  description: "SaaS Boilerplate - Build your SaaS faster.",
  url: "https://xpresaas.com",
  authors: [
    { name: "Gideon Ofori Addo", url: "https://github.com/wuzgood98" },
    { name: "Obed Ehoneah", url: "https://github.com/ehoneahobed" },
  ],
  og: "https://xpresaas.com/og.png",
  themeColors: {
    light: "#ffffff",
    dark: "#000000",
  },
};
