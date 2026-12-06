(function (root, factory) {
  'use strict';

  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.PortfolioAssistant = api;
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  const profile = {
    name: 'Folly Pharel FOLIGAN AZEDOHO',
    firstName: 'Pharel',
    school: "ESGIS (École Supérieure de Gestion, d'Informatique et des Sciences), Lomé, Togo",
    level: 'Licence 2 en Intelligence Artificielle et Big Data, après validation de la L1',
    baccalaureate: 'baccalauréat série F2 (électronique), obtenu en 2025',
    city: 'Lomé, Togo',
    email: 'pharelffoligan@gmail.com',
    phone: '+228 98 08 02 46',
    linkedin: 'https://www.linkedin.com/in/folly-pharel-foligan-azedoho',
    github: 'https://github.com/PharelFOLIGAN',
    availability: 'disponible pour un stage ou des missions freelance en développement web, Python ou IA, en présentiel à Lomé ou à distance',
    languages: 'français (courant) et anglais (niveau B1)',
    skills: {
      mastered: ['HTML / CSS', 'JavaScript', 'Arduino / Capteurs', 'Git / GitHub', 'Vercel / Netlify'],
      web: ['TypeScript', 'React', 'Next.js', 'Node.js', 'Drizzle ORM', 'JWT'],
      data: ['PostgreSQL', 'SQL', 'API Gemini', 'Pandas / NumPy'],
      programming: ['Tkinter', 'C++'],
      learning: ['Python', 'machine learning', 'statistiques', 'Big Data', 'anglais (B1)']
    },
    projects: [
      {
        name: 'Liora',
        description: "une application web avec générateur de CV, résumeur de PDF et correcteur de texte via l'API Gemini, développée avec Next.js et PostgreSQL, mise en ligne sur Vercel (liora-ai.vercel.app)",
        technologies: 'Next.js, React 19, TypeScript, PostgreSQL, Drizzle ORM, Gemini AI, JWT',
        aliases: ['liora', 'loria']
      },
      {
        name: 'Folder Compressor',
        description: 'une application de bureau avec interface graphique qui compresse en lot des sous-dossiers en archives .zip, .cbz ou .7z',
        technologies: 'Python, Tkinter, zipfile',
        aliases: ['folder compressor', 'compression de dossiers', 'compresseur de dossiers'],
        repository: 'github.com/arielleEi/Folder-Compressor'
      },
      {
        name: 'Systèmes automatisés sur Arduino',
        description: 'des prototypes électroniques : parking automatisé, feux tricolores adaptatifs, éclairage par détection de présence et capteurs IR ou de température',
        technologies: 'Arduino, C/C++, capteurs infrarouges, de présence et de température',
        aliases: ['arduino', 'parking automatise', 'feux tricolores', 'systemes automatises']
      },
      {
        name: 'Site vitrine Groupe Le Champion',
        description: 'une proposition de site vitrine pour une chaîne de supermarchés au Togo',
        technologies: 'HTML, CSS, JavaScript, Netlify',
        aliases: ['groupe le champion', 'le champion', 'supermarche']
      },
      {
        name: "La Maison D'À Côté",
        description: "une proposition de site vitrine pour une maison d'hôtes à Lomé avec galerie interactive et simulateur de séjour",
        technologies: 'HTML, CSS, JavaScript, Netlify',
        aliases: ['la maison d a cote', 'maison d a cote', 'maison cote']
      },
      {
        name: 'Mint Hotel Togo',
        description: 'un concept de site vitrine pour un hôtel à Djidjolé (Lomé) connecté à WhatsApp',
        technologies: 'HTML, CSS, JavaScript, Netlify',
        aliases: ['mint hotel', 'mint']
      },
      {
        name: 'Résidence Fafa',
        description: 'une maquette de site vitrine pour une résidence hôtelière à Totsi (Lomé)',
        technologies: 'HTML, CSS, JavaScript, Netlify',
        aliases: ['residence fafa', 'fafa']
      },
      {
        name: 'Raknis Fashion Boutique',
        description: 'une vitrine web pour une boutique de prêt-à-porter et d’accessoires à Lomé avec contact WhatsApp',
        technologies: 'HTML, CSS, JavaScript, Netlify',
        aliases: ['raknis', 'rhakis', 'fashion boutique']
      }
    ]
  };

  function normalize(value) {
    return String(value || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9+#]+/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');
  }

  function hasAny(text, phrases) {
    const paddedText = ` ${normalize(text)} `;
    return phrases.some(phrase => {
      const normalizedPhrase = normalize(phrase);
      return normalizedPhrase && paddedText.includes(` ${normalizedPhrase} `);
    });
  }

  function skillsAnswer() {
    const skills = profile.skills;
    return [
      `Compétences de ${profile.firstName} :`,
      `- Maîtrisé : ${skills.mastered.join(', ')}`,
      `- Notions — Web : ${skills.web.join(', ')}`,
      `- Notions — Données & IA : ${skills.data.join(', ')}`,
      `- Notions — Programmation & bureau : ${skills.programming.join(', ')}`,
      `- En apprentissage : ${skills.learning.join(', ')}`
    ].join('\n');
  }

  function respond(question) {
    const text = normalize(question);
    if (!text) {
      return `Posez-moi une question sur le parcours, les compétences ou les projets de ${profile.firstName}.`;
    }

    if (/^(bonjour|salut|hello|bonsoir|hey|coucou)( (pharel|a tous|a toutes|a vous))?$/.test(text)) {
      return `Bonjour. Je peux vous renseigner sur les projets, les services, les compétences, la formation ou les coordonnées de ${profile.firstName}.`;
    }
    if (['merci', 'merci beaucoup', 'thanks', 'thanks a lot', 'parfait', 'super', 'top'].includes(text)) {
      return 'Avec plaisir. N’hésitez pas si vous avez une autre question.';
    }
    if (/^(au revoir|bye|a plus|a bientot|ciao)( pharel)?$/.test(text)) {
      return `Au revoir et merci de votre visite. Contact direct : ${profile.email}.`;
    }

    // Match explicit project names first. Generic terms such as “CV” and “React”
    // are deliberately not project aliases so they cannot swallow other intents.
    const project = profile.projects.find(item => hasAny(text, item.aliases));
    if (project) {
      const repository = project.repository ? ` Dépôt public : ${project.repository}.` : '';
      return `${project.name} : c’est ${project.description}. Technologies : ${project.technologies}.${repository}`;
    }

    if (hasAny(text, ['cv', 'curriculum vitae', 'curriculum', 'telecharger', 'telechargement'])) {
      return 'Le CV PDF est téléchargeable depuis le bouton « Télécharger CV » en haut de page ou dans la section Contact.';
    }
    if (hasAny(text, ['contact', 'contacter', 'joindre', 'email', 'mail', 'telephone', 'tel', 'numero', 'phone', 'linkedin', 'github', 'whatsapp'])) {
      return `Joindre ${profile.firstName} :\n- Email : ${profile.email}\n- Tél / WhatsApp : ${profile.phone}\n- GitHub : ${profile.github}\n- LinkedIn : ${profile.linkedin}`;
    }
    if (hasAny(text, ['stage', 'alternance', 'recrutement', 'recruteur', 'recruter', 'disponible', 'disponibilite', 'emploi', 'job', 'travail'])) {
      return `${profile.firstName} est ${profile.availability}. Contact : ${profile.email} ou ${profile.phone}.`;
    }
    if (hasAny(text, ['ecole', 'esgis', 'etudes', 'etudiant', 'etudiants', 'etudier', 'formation', 'licence', 'bac', 'parcours', 'l1', 'l2'])) {
      return `${profile.firstName} poursuit sa ${profile.level} à l’${profile.school}, après son ${profile.baccalaureate}.`;
    }
    if (hasAny(text, ['experience', 'experiences', 'entreprise', 'professionnel', 'professionnelle'])) {
      return `${profile.firstName} n’a pas encore d’expérience en entreprise. Son portfolio présente Liora, cinq sites vitrines, des prototypes Arduino et Folder Compressor, un outil Python open source dont le dépôt public est sous le compte arielleEi.`;
    }
    if (hasAny(text, ['langue', 'langues', 'anglais', 'francais', 'parle'])) {
      return `${profile.firstName} parle ${profile.languages}.`;
    }
    if (hasAny(text, ['ville', 'localisation', 'pays', 'togo', 'lome', 'habite'])) {
      return `${profile.firstName} est basé à ${profile.city} et est ouvert au travail à distance.`;
    }
    if (hasAny(text, ['service', 'services', 'prestation', 'prestations', 'freelance', 'mission', 'missions', 'site vitrine', 'sites vitrines'])) {
      return `${profile.firstName} propose la création de sites vitrines responsive (HTML/CSS/JS), des prototypes d’applications web et IA (Next.js, Gemini), ainsi que des scripts Python et systèmes Arduino.`;
    }
    if (hasAny(text, ['competence', 'competences', 'skill', 'skills', 'stack', 'technologie', 'technologies', 'langage', 'langages', 'savoir faire', 'maitrise'])) {
      return skillsAnswer();
    }
    if (hasAny(text, ['projet', 'projets', 'realisation', 'realisations', 'portfolio', 'travaux'])) {
      return `${profile.firstName} présente 8 projets : Liora, Folder Compressor, des systèmes Arduino et cinq sites vitrines sur Netlify. Demandez-moi le nom d’un projet pour en savoir plus.`;
    }
    if (hasAny(text, ['python', 'typescript', 'sql', 'c++', 'react', 'next', 'gemini', 'arduino', 'machine learning', 'big data'])) {
      return skillsAnswer();
    }
    if (hasAny(text, ['qui est', 'presente', 'a propos', 'parle moi de'])) {
      return `${profile.name} poursuit sa ${profile.level} à l’${profile.school}, après avoir obtenu son ${profile.baccalaureate}.`;
    }

    return 'Je peux répondre sur ses 8 projets (Liora, Folder Compressor, Arduino...), ses services, ses compétences, sa formation ESGIS ou sa disponibilité.';
  }

  return Object.freeze({ profile, normalize, hasAny, respond });
});
