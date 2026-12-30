// Dates are "YYYY-MM"; endDate is "present" while still studying. `logo` is optional, 200x200 in public/img/education/.
const education = [
  {
    // CFGS (Ciclo Formativo de Grado Superior) has no English acronym; this matches the English résumé.
    title: "Higher Vocational Training in Web Application Development",
    institution: "Institut TIC de Barcelona",
    logo: "/img/education/institut-tic-barcelona.jpg",
    startDate: "2025-09",
    endDate: "present",
    translation: {
      es: {
        title: "CFGS de Desarrollo de Aplicaciones Web",
      },
    },
  },
  {
    title: "Intermediate Vocational Training in Microcomputer Systems and Networks",
    institution: "Institut de Palamós",
    startDate: "2023-09",
    endDate: "2025-06",
    translation: {
      es: {
        title: "CFGM de Sistemas Microinformáticos y Redes",
      },
    },
  },
];

export default education;
