import { defineConfig } from "vitepress";

export default defineConfig({
  title: "Node Testing Lab",
  description:
    "Testing & CI für Node: Jest, Supertest, MongoDB, Socket.io, GitHub Actions",
  lang: "de-DE",
  base: "/Node_Testing/", // Repo-Name, sonst fehlt auf GitHub Pages das CSS

  themeConfig: {
    nav: [
      { text: "Start", link: "/" },
      { text: "Grundlagen", link: "/grundlagen/" },
    ],

    outline: { level: [2, 4], label: "Auf dieser Seite" },
    docFooter: { prev: "Zurück", next: "Weiter" },

    // Links OHNE base schreiben, VitePress setzt es selbst davor
    sidebar: [
      {
        text: "Grundlagen",
        items: [
          { text: "Übersicht", link: "/grundlagen/" },
          { text: "Block 1: Setup & Jest", link: "/grundlagen/01-setup" },
          {
            text: "Block 2: AAA, Matcher, TDD",
            link: "/grundlagen/02-aaa-tdd",
          },
          {
            text: "Block 3: it.each & Grenzfälle",
            link: "/grundlagen/03-grenzfaelle",
          },
        ],
      },
    ],

    socialLinks: [
      { icon: "github", link: "https://github.com/Euka18/Node_Testing" },
    ],
    search: { provider: "local" }, // Suchfeld oben rechts
  },
});
