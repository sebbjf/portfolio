const projects = [
  // {
  //   name: "white---noise",
  //   description:
  //     "Search for albums and artists. See the tracklist and play some previews. Used Spotify API.",
  //   built_with: ["Astro", "Spotify API"],
  //   url: "https://white-noise.vercel.app/",
  //   image: "white---noise.jpg",
  //   translation: {
  //     es: {
  //       description:
  //         "Buscar álbumes y artistas. Ver la lista de canciones y reproducir algunas vistas previas. Utilizado API de Spotify.",
  //     },
  //   },
  // },
  {
    name: "Lino",
    description: "Moodboard that exports your palette and fonts.",
    built_with: ["React", "TypeScript", "Tailwind"],
    url: "https://lino.sebastianjf.com/",
    page: "/lino", // the card opens this page instead of the url
    image: "lino.jpg",
    video: "/videos/lino.mp4",
    translation: {
      es: {
        description: "Moodboard que exporta tu paleta y tus fuentes.",
      },
    },
  },
  {
    name: "Tilt UI",
    description: "React components for actions that can wait, fail or be undone.",
    built_with: ["React", "TypeScript", "Tailwind"],
    url: "https://github.com/sebbjf/tilt-ui",
    page: "/tilt-ui",
    image: "tilt-ui.jpg",
    video: "/videos/tilt-ui-hover.mp4",
    translation: {
      es: {
        description: "Componentes de React para acciones que pueden tardar, fallar o deshacerse.",
      },
    },
  },
  {
    name: "Kuma",
    description: "Multipurpose Discord bot, verified by Discord.",
    built_with: ["Node.js", "Discord.js"],
    url: "https://github.com/sebbjf/kuma",
    image: "kuma.jpg",
    translation: {
      es: {
        description: "Bot multipropósito de Discord, verificado por Discord.",
      },
    },
  },
  {
    name: "wtxted",
    description: "Text editor that runs in the terminal on Unix-like systems.",
    built_with: ["Rust"],
    url: "https://github.com/sebbjf/wtxted",
    image: "wtxted.jpg",
    translation: {
      es: {
        description: "Editor de texto que funciona en la terminal de sistemas tipo Unix.",
      },
    },
  },
  // {
  //   name: "Fast Food Restaurant",
  //   description: "Fast food restaurant web page, done with no frameworks.",
  //   built_with: ["HTML", "CSS", "JavaScript"],
  //   url: "https://sebbjf.github.io/burguers-web/",
  //   image: "fast-food.png",
  //   translation: {
  //     es: {
  //       description: "Página web de restaurante de comida rápida, hecha sin ningun framework.",
  //     },
  //   },
  // },
];

export default projects;
