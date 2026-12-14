-- NEXORA — Jeu de données de démonstration FICTIF (Hackathon Les Pros de la Tech)
-- Toutes les entités ci-dessous portent isDemo = true et sont purement illustratives.
-- Elles ne représentent pas des données officielles de l'Institut français du Togo.

INSERT INTO "Community" (
  "id", "name", "slug", "description", "domain", "email", "phone", "website",
  "socialLinks", "location", "responsibleName", "responsibleEmail",
  "status", "isPublic", "isDemo", "joinedAt", "createdAt", "updatedAt"
) VALUES
(
  'comm_pylome_demo',
  'PyLomé Lab',
  'pylome-lab',
  'Communauté de démonstration dédiée à l''apprentissage de Python, à la science des données appliquée et aux ateliers d''intelligence artificielle ouverts aux étudiants et développeurs de Lomé.',
  'Intelligence Artificielle & Data',
  'contact@pylome-demo.tg',
  '+228 90 00 10 01',
  'https://pylome-demo.example.tg',
  '{"github":"https://github.com/pylome-demo","linkedin":"https://linkedin.com/company/pylome-demo"}',
  'Lomé — Quartier Administratif',
  'Kofi Mensah-Atsu (Démo)',
  'kofi.mensah@pylome-demo.tg',
  'ACTIVE', true, true, NOW() - INTERVAL '14 months', NOW() - INTERVAL '14 months', NOW()
),
(
  'comm_cloud_demo',
  'Togo Cloud & DevOps Guild',
  'togo-cloud-devops-guild',
  'Communauté fictive rassemblant ingénieurs systèmes, architectes cloud et passionnés d''automatisation autour de Kubernetes, Linux et l''infrastructure résiliente.',
  'Cloud & DevOps',
  'guild@togocloud-demo.tg',
  '+228 90 00 10 02',
  'https://togocloud-demo.example.tg',
  '{"github":"https://github.com/togocloud-demo","x":"https://x.com/togocloud_demo"}',
  'Lomé — Tokoin',
  'Afiwa Koudou (Démo)',
  'afiwa.koudou@togocloud-demo.tg',
  'ACTIVE', true, true, NOW() - INTERVAL '11 months', NOW() - INTERVAL '11 months', NOW()
),
(
  'comm_cyber_demo',
  'Lomé CyberShield Collective',
  'lome-cybershield-collective',
  'Collectif fictif de sensibilisation à la cybersécurité, aux bonnes pratiques OWASP, à la protection des données et aux exercices CTF éthiques.',
  'Cybersécurité',
  'sec@cybershield-demo.tg',
  '+228 90 00 10 03',
  'https://cybershield-demo.example.tg',
  '{"linkedin":"https://linkedin.com/company/cybershield-demo"}',
  'Lomé — Nyékonakpoè',
  'Yao Agbeko (Démo)',
  'yao.agbeko@cybershield-demo.tg',
  'ACTIVE', true, true, NOW() - INTERVAL '9 months', NOW() - INTERVAL '9 months', NOW()
),
(
  'comm_femmes_demo',
  'Femmes & Code Togo',
  'femmes-et-code-togo',
  'Initiative fictive favorisant l''inclusion numérique, le mentorat féminin en développement web/mobile et la conduite de projets numériques collaboratifs.',
  'Développement Web & Mobile',
  'equipe@femmescode-demo.tg',
  '+228 90 00 10 04',
  'https://femmescode-demo.example.tg',
  '{"linkedin":"https://linkedin.com/company/femmescode-demo","x":"https://x.com/femmescode_demo"}',
  'Lomé — Bè-Kpota',
  'Essi Lawson (Démo)',
  'essi.lawson@femmescode-demo.tg',
  'ACTIVE', true, true, NOW() - INTERVAL '16 months', NOW() - INTERVAL '16 months', NOW()
),
(
  'comm_civic_demo',
  'OpenData Golfe Lab',
  'opendata-golfe-lab',
  'Laboratoire citoyen fictif explorant l''ouverture des données urbaines, la cartographie participative et les outils numériques d''intérêt général.',
  'Civic Tech & Open Data',
  'lab@opendatagolfe-demo.tg',
  '+228 90 00 10 05',
  'https://opendatagolfe-demo.example.tg',
  '{"github":"https://github.com/opendatagolfe-demo"}',
  'Lomé — Adidogomé',
  'Komlan Djondo (Démo)',
  'komlan.djondo@opendatagolfe-demo.tg',
  'ACTIVE', true, true, NOW() - INTERVAL '8 months', NOW() - INTERVAL '8 months', NOW()
),
(
  'comm_iot_demo',
  'Hardware & IoT Lomé Makers',
  'hardware-iot-lome-makers',
  'Communauté fictive d''électronique embarquée, impression 3D et capteurs environnementaux pour l''agriculture et la ville durable.',
  'IoT & Robotique',
  'makers@iotlome-demo.tg',
  '+228 90 00 10 06',
  NULL,
  '{"github":"https://github.com/iotlome-demo"}',
  'Lomé — Agoè-Nyivé',
  'Kodjo Amegah (Démo)',
  'kodjo.amegah@iotlome-demo.tg',
  'INACTIVE', true, true, NOW() - INTERVAL '18 months', NOW() - INTERVAL '18 months', NOW()
)
ON CONFLICT ("id") DO NOTHING;

-- Membres clés fictifs des communautés
INSERT INTO "CommunityMember" ("id", "communityId", "fullName", "roleTitle", "email", "isPrimary", "isActive")
VALUES
('mem_1', 'comm_pylome_demo', 'Kofi Mensah-Atsu (Démo)', 'Coordinateur principal', 'kofi.mensah@pylome-demo.tg', true, true),
('mem_2', 'comm_pylome_demo', 'Akossiwa Tettekpoe (Démo)', 'Responsable ateliers IA', 'akossiwa@pylome-demo.tg', false, true),
('mem_3', 'comm_cloud_demo', 'Afiwa Koudou (Démo)', 'Lead Communauté', 'afiwa.koudou@togocloud-demo.tg', true, true),
('mem_4', 'comm_cyber_demo', 'Yao Agbeko (Démo)', 'Coordinateur Sécurité', 'yao.agbeko@cybershield-demo.tg', true, true),
('mem_5', 'comm_femmes_demo', 'Essi Lawson (Démo)', 'Directrice Programme', 'essi.lawson@femmescode-demo.tg', true, true),
('mem_6', 'comm_civic_demo', 'Komlan Djondo (Démo)', 'Référent Open Data', 'komlan.djondo@opendatagolfe-demo.tg', true, true),
('mem_7', 'comm_iot_demo', 'Kodjo Amegah (Démo)', 'Animateur Lab', 'kodjo.amegah@iotlome-demo.tg', true, false)
ON CONFLICT ("id") DO NOTHING;

-- Comptes utilisateurs de démonstration (rôles applicatifs synchronisés)
INSERT INTO "User" ("id", "clerkUserId", "fullName", "email", "role", "communityId", "isActive", "createdAt", "updatedAt")
VALUES
-- Compte admin de démonstration locale : lié à cursor/identity.dev.ts (sub = user:dev).
-- Aucun visiteur publié ne peut s'auto-attribuer ce rôle.
('usr_admin_demo', 'cursor_preview_user:dev', 'Direction Projets Numériques (Démo)', 'admin-demo@nexora.local', 'ADMIN_INSTITUT', NULL, true, NOW() - INTERVAL '6 months', NOW()),
('usr_resp_pylome', 'demo_resp_pylome', 'Kofi Mensah-Atsu (Démo)', 'kofi.mensah@pylome-demo.tg', 'RESPONSABLE_COMMUNAUTE', 'comm_pylome_demo', true, NOW() - INTERVAL '5 months', NOW()),
('usr_resp_femmes', 'demo_resp_femmes', 'Essi Lawson (Démo)', 'essi.lawson@femmescode-demo.tg', 'RESPONSABLE_COMMUNAUTE', 'comm_femmes_demo', true, NOW() - INTERVAL '5 months', NOW()),
('usr_resp_cloud', 'demo_resp_cloud', 'Afiwa Koudou (Démo)', 'afiwa.koudou@togocloud-demo.tg', 'RESPONSABLE_COMMUNAUTE', 'comm_cloud_demo', true, NOW() - INTERVAL '4 months', NOW())
ON CONFLICT ("id") DO NOTHING;

-- Documents privés de conventions (stockage privé en base, jamais exposés publiquement)
INSERT INTO "Document" (
  "id", "title", "fileName", "mimeType", "fileSize", "fileData",
  "storageScope", "isSharedWithCommunity", "communityId", "uploadedById", "createdAt", "updatedAt"
) VALUES
(
  'doc_conv_pylome',
  'Convention-cadre PyLomé Lab 2026 (Démo)',
  'convention-pylome-2026-demo.txt',
  'text/plain; charset=utf-8',
  412,
  convert_to(E'CONVENTION DE COLLABORATION (DOCUMENT DE DEMONSTRATION FICTIF)\nReference : CONV-2026-PYL-001\nCommunaute : PyLome Lab (Demo)\nObjet : Cycle d''ateliers Python & IA responsable a Lome.\nClause de confidentialite : Document reserve a l''administration et aux responsables autorises.\n', 'UTF8'),
  'PRIVATE', true, 'comm_pylome_demo', 'usr_admin_demo', NOW() - INTERVAL '9 months', NOW()
),
(
  'doc_conv_cloud',
  'Convention Cloud & DevOps Guild (Démo — Confidentiel Admin)',
  'convention-cloud-2026-demo.txt',
  'text/plain; charset=utf-8',
  389,
  convert_to(E'CONVENTION DE PARTENARIAT TECHNIQUE (DOCUMENT DE DEMONSTRATION FICTIF)\nReference : CONV-2026-CLD-002\nCommunaute : Togo Cloud & DevOps Guild (Demo)\nStatut d''acces : Reserve strictement a l''administration institutionnelle.\n', 'UTF8'),
  'PRIVATE', false, 'comm_cloud_demo', 'usr_admin_demo', NOW() - INTERVAL '10 months', NOW()
),
(
  'doc_conv_femmes',
  'Convention Programme Inclusion Femmes & Code (Démo)',
  'convention-femmes-code-2026-demo.txt',
  'text/plain; charset=utf-8',
  404,
  convert_to(E'CONVENTION PROGRAMME INCLUSION NUMERIQUE (DOCUMENT DE DEMONSTRATION FICTIF)\nReference : CONV-2026-FCT-004\nCommunaute : Femmes & Code Togo (Demo)\nObjet : Sessions mensuelles de mentorat web & mobile.\n', 'UTF8'),
  'PRIVATE', true, 'comm_femmes_demo', 'usr_admin_demo', NOW() - INTERVAL '4 months', NOW()
)
ON CONFLICT ("id") DO NOTHING;

-- Conventions (échéances étagées pour tester les alertes 30j, 60j, 90j et expirées)
INSERT INTO "Convention" (
  "id", "reference", "title", "objective", "description", "communityId",
  "signatureDate", "startDate", "endDate", "status", "documentId",
  "observations", "isSharedWithCommunity", "isDemo", "createdAt", "updatedAt"
) VALUES
(
  'conv_001',
  'CONV-2026-PYL-001',
  'Partenariat Ateliers Python & IA Responsable',
  'Co-organisation de 6 ateliers pratiques IA et Data Science',
  'Convention de démonstration couvrant la mise à disposition d''espaces de médiation numérique et le suivi trimestriel des indicateurs d''impact.',
  'comm_pylome_demo',
  NOW() - INTERVAL '10 months',
  NOW() - INTERVAL '10 months',
  NOW() + INTERVAL '45 days',
  'EXPIRING',
  'doc_conv_pylome',
  'Renouvellement à préparer dans la fenêtre des 60 jours.',
  true, true, NOW() - INTERVAL '10 months', NOW()
),
(
  'conv_002',
  'CONV-2026-CLD-002',
  'Cycle DevOps, Cloud Souverain & Linux',
  'Accompagnement technique sur les infrastructures cloud et CI/CD',
  'Convention fictive incluant des laboratoires mensuels d''architecture système et de déploiement sécurisé.',
  'comm_cloud_demo',
  NOW() - INTERVAL '11 months',
  NOW() - INTERVAL '11 months',
  NOW() + INTERVAL '20 days',
  'EXPIRING',
  'doc_conv_cloud',
  'Échéance critique sous 30 jours — revue administrative requise.',
  false, true, NOW() - INTERVAL '11 months', NOW()
),
(
  'conv_003',
  'CONV-2026-CYB-003',
  'Sensibilisation Cybersécurité & Protection des Données',
  'Conférences trimestrielles sur l''hygiène numérique et la loi 2019-014',
  'Convention fictive orientée sensibilisation des jeunes professionnels à la sécurité applicative.',
  'comm_cyber_demo',
  NOW() - INTERVAL '8 months',
  NOW() - INTERVAL '8 months',
  NOW() + INTERVAL '78 days',
  'ACTIVE',
  NULL,
  'Échéance à moins de 90 jours — prévoir le bilan intermédiaire.',
  true, true, NOW() - INTERVAL '8 months', NOW()
),
(
  'conv_004',
  'CONV-2026-FCT-004',
  'Programme Mentorat Femmes & Code Lomé',
  'Ateliers mensuels de codage et d''insertion professionnelle',
  'Convention pluriannuelle fictive favorisant la mixité dans les métiers du numérique.',
  'comm_femmes_demo',
  NOW() - INTERVAL '4 months',
  NOW() - INTERVAL '4 months',
  NOW() + INTERVAL '240 days',
  'ACTIVE',
  'doc_conv_femmes',
  'Exécution nominale, forte participation constatée.',
  true, true, NOW() - INTERVAL '4 months', NOW()
),
(
  'conv_005',
  'CONV-2025-ODG-005',
  'Prototype Cartographie Ouverte de Lomé',
  'Exploration de jeux de données urbains ouverts',
  'Convention fictive arrivée à terme, en attente d''évaluation finale pour reconduction éventuelle.',
  'comm_civic_demo',
  NOW() - INTERVAL '14 months',
  NOW() - INTERVAL '14 months',
  NOW() - INTERVAL '12 days',
  'EXPIRED',
  NULL,
  'Expirée depuis 12 jours — clôturer ou engager un avenant.',
  false, true, NOW() - INTERVAL '14 months', NOW()
),
(
  'conv_006',
  'CONV-2026-IOT-006',
  'Résidence Makers & Capteurs Environnementaux',
  'Prototypage matériel bas coût pour le suivi climatique',
  'Convention fictive renouvelée mais activités récemment ralenties.',
  'comm_iot_demo',
  NOW() - INTERVAL '6 months',
  NOW() - INTERVAL '6 months',
  NOW() + INTERVAL '150 days',
  'RENEWED',
  NULL,
  'Relancer la communauté pour planifier le prochain atelier.',
  true, true, NOW() - INTERVAL '6 months', NOW()
)
ON CONFLICT ("id") DO NOTHING;

-- Événements répartis sur plusieurs mois pour alimenter les graphiques réels
INSERT INTO "Event" (
  "id", "title", "slug", "description", "communityId", "eventType", "location",
  "startDate", "endDate", "objectives", "results", "difficulties", "recommendations",
  "participantCount", "uniqueParticipantCount", "status", "visibility", "reportContent",
  "isDemo", "createdById", "createdAt", "updatedAt"
) VALUES
(
  'evt_001',
  'Atelier Initiation Python & Analyse de Données',
  'atelier-initiation-python-analyse-donnees',
  'Session pratique d''introduction à Python et Pandas appliqués à des jeux de données ouverts locaux.',
  'comm_pylome_demo', 'Atelier pratique', 'Salle Médiathèque Numérique (Démo)',
  NOW() - INTERVAL '165 days', NOW() - INTERVAL '165 days' + INTERVAL '3 hours',
  'Former 45 étudiants aux bases de l''analyse de données avec Python.',
  '48 participants présents, 32 notebooks complétés avec succès.',
  'Débit Wi-Fi saturé lors du téléchargement simultané des bibliothèques.',
  'Préparer des clés USB de dépendances hors ligne pour les prochains ateliers.',
  48, 46, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Atelier Initiation Python\n\nL''atelier a réuni 48 participants autour de cas concrets d''analyse de données. 32 participants ont finalisé leur premier tableau de bord analytique.',
  true, 'usr_resp_pylome', NOW() - INTERVAL '175 days', NOW() - INTERVAL '160 days'
),
(
  'evt_002',
  'Conférence IA Responsable & Enjeux Francophones',
  'conference-ia-responsable-francophone',
  'Table ronde et démonstrations autour des modèles de langage, de l''éthique et de la souveraineté numérique.',
  'comm_pylome_demo', 'Conférence', 'Auditorium Principal (Démo)',
  NOW() - INTERVAL '95 days', NOW() - INTERVAL '95 days' + INTERVAL '2 hours',
  'Sensibiliser les communautés tech aux usages responsables de l''IA générative.',
  '92 participants, 4 intervenants, publication d''une charte de bonnes pratiques.',
  'Temps d''échange questions-réponses trop court face à l''affluence.',
  'Prévoir 45 minutes dédiées aux débats lors des prochaines conférences.',
  92, 85, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Conférence IA Responsable\n\nForte mobilisation de l''écosystème (92 participants). Les échanges ont mis en lumière le besoin d''outils locaux de pilotage et de mesure d''impact.',
  true, 'usr_admin_demo', NOW() - INTERVAL '110 days', NOW() - INTERVAL '90 days'
),
(
  'evt_003',
  'Lab Kubernetes & Déploiement Continu',
  'lab-kubernetes-deploiement-continu',
  'Atelier technique consacré à la conteneurisation Docker et au déploiement continu sécurisé.',
  'comm_cloud_demo', 'Atelier pratique', 'Espace Coworking Lab (Démo)',
  NOW() - INTERVAL '130 days', NOW() - INTERVAL '130 days' + INTERVAL '4 hours',
  'Déployer une application microservices complète sur un cluster de test.',
  '36 participants, 100 % des binômes ont livré un pipeline fonctionnel.',
  'Prérequis matériels hétérogènes sur les postes des participants.',
  'Utiliser des environnements cloud éphémères préparés à l''avance.',
  36, 34, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Lab Kubernetes\n\nLes 18 binômes ont déployé avec succès une pile conteneurisée et testé la supervision des services.',
  true, 'usr_resp_cloud', NOW() - INTERVAL '145 days', NOW() - INTERVAL '125 days'
),
(
  'evt_004',
  'Meetup Architecture Cloud & FinOps',
  'meetup-architecture-cloud-finops',
  'Retours d''expérience sur l''optimisation des coûts cloud pour les startups et associations togolaises.',
  'comm_cloud_demo', 'Meetup', 'Salle Conférence B (Démo)',
  NOW() - INTERVAL '42 days', NOW() - INTERVAL '42 days' + INTERVAL '2 hours',
  'Partager des grilles de maîtrise budgétaire cloud.',
  '54 participants, 3 études de cas détaillées.',
  'Aucun incident majeur.',
  'Organiser un atelier de suivi centré sur PostgreSQL managé.',
  54, 49, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Meetup FinOps\n\nTrois retours terrain concrets ont permis d''identifier des pistes de réduction de coûts de 30 % sur les architectures web locales.',
  true, 'usr_resp_cloud', NOW() - INTERVAL '55 days', NOW() - INTERVAL '38 days'
),
(
  'evt_005',
  'Atelier OWASP & Sécurité des API Modernes',
  'atelier-owasp-securite-api-modernes',
  'Audit pratique des vulnérabilités courantes (IDOR, injections, gestion de sessions) sur des applications web.',
  'comm_cyber_demo', 'Atelier pratique', 'Salle Formation Numérique (Démo)',
  NOW() - INTERVAL '70 days', NOW() - INTERVAL '70 days' + INTERVAL '3 hours',
  'Sensibiliser les développeurs au top 10 OWASP API Security.',
  '44 participants, checklist de revue de sécurité adoptée par 6 équipes.',
  'Niveau technique très varié dans la salle.',
  'Scinder les prochaines sessions en parcours débutant et avancé.',
  44, 41, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Sécurité des API\n\nAtelier très interactif mettant l''accent sur le contrôle d''accès serveur et la protection des données personnelles.',
  true, 'usr_admin_demo', NOW() - INTERVAL '85 days', NOW() - INTERVAL '65 days'
),
(
  'evt_006',
  'Bootcamp Femmes & Code : Création d''API TypeScript',
  'bootcamp-femmes-code-api-typescript',
  'Journée intensive de mentorat en développement Full-Stack TypeScript et bonnes pratiques Git.',
  'comm_femmes_demo', 'Bootcamp', 'Grand Hall Numérique (Démo)',
  NOW() - INTERVAL '110 days', NOW() - INTERVAL '110 days' + INTERVAL '6 hours',
  'Accompagner 60 participantes dans la réalisation d''un projet web déployé.',
  '68 participantes, 14 mini-projets présentés en fin de journée.',
  'Besoin accru en mentors seniors lors de la phase de déploiement.',
  'Mobiliser 4 mentors supplémentaires via les communautés partenaires.',
  68, 66, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Bootcamp Femmes & Code\n\nExcellente dynamique collective : 68 participantes ont conçu et déployé 14 prototypes web documentés.',
  true, 'usr_resp_femmes', NOW() - INTERVAL '125 days', NOW() - INTERVAL '105 days'
),
(
  'evt_007',
  'Session Mentorat UI/UX & Accessibilité Web',
  'session-mentorat-ui-ux-accessibilite',
  'Atelier de conception centrée utilisateur, contrastes accessibles et design responsive.',
  'comm_femmes_demo', 'Atelier pratique', 'Salle Atelier Créatif (Démo)',
  NOW() - INTERVAL '18 days', NOW() - INTERVAL '18 days' + INTERVAL '3 hours',
  'Former les participantes aux critères essentiels d''accessibilité WCAG.',
  '57 participantes présentes, 10 maquettes auditées.',
  NULL, NULL,
  57, 52, 'COMPLETED', 'PUBLIC',
  NULL,
  true, 'usr_resp_femmes', NOW() - INTERVAL '35 days', NOW() - INTERVAL '15 days'
),
(
  'evt_008',
  'Cartopartie OpenData & Mobilité Urbaine',
  'cartopartie-opendata-mobilite-urbaine',
  'Collecte collaborative et visualisation de points d''intérêt éducatifs et numériques dans le Grand Lomé.',
  'comm_civic_demo', 'Hackathon', 'Campus Numérique Partenaire (Démo)',
  NOW() - INTERVAL '52 days', NOW() - INTERVAL '52 days' + INTERVAL '5 hours',
  'Cartographier 80 lieux ressources numériques ouverts aux jeunes.',
  '61 participants, 94 points vérifiés et publiés en données ouvertes.',
  'Validation terrain ralentie par la pluie en matinée.',
  'Planifier une session de vérification qualité à J+7.',
  61, 58, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Cartopartie OpenData\n\n94 lieux ressources numériques ont été recensés et qualifiés avec l''appui de 61 contributeurs.',
  true, 'usr_admin_demo', NOW() - INTERVAL '68 days', NOW() - INTERVAL '48 days'
),
(
  'evt_009',
  'Atelier Capteurs Environnementaux Arduino',
  'atelier-capteurs-environnementaux-arduino',
  'Initiation au montage de capteurs de qualité de l''air à bas coût.',
  'comm_iot_demo', 'Atelier pratique', 'FabLab Partenaire (Démo)',
  NOW() - INTERVAL '140 days', NOW() - INTERVAL '140 days' + INTERVAL '4 hours',
  'Assembler 8 prototypes fonctionnels de stations météo éducatives.',
  '29 participants, 7 prototypes assemblés et calibrés.',
  'Retard d''approvisionnement sur certains composants électroniques.',
  'Commander les kits 4 semaines avant l''événement.',
  29, 28, 'COMPLETED', 'PUBLIC',
  E'## Compte rendu — Atelier Capteurs IoT\n\n7 stations de mesure ont été assemblées par les équipes étudiantes.',
  true, 'usr_admin_demo', NOW() - INTERVAL '155 days', NOW() - INTERVAL '135 days'
),
(
  'evt_010',
  'Forum Annuel des Communautés Tech de Lomé',
  'forum-annuel-communautes-tech-lome',
  'Rencontre inter-communautés dédiée à la programmation annuelle, aux retours d''impact et aux synergies.',
  'comm_pylome_demo', 'Conférence', 'Auditorium Principal (Démo)',
  NOW() + INTERVAL '14 days', NOW() + INTERVAL '14 days' + INTERVAL '4 hours',
  'Réunir les responsables des communautés et partenaires autour du bilan annuel.',
  NULL, NULL, NULL,
  0, NULL, 'APPROVED', 'PUBLIC', NULL,
  true, 'usr_admin_demo', NOW() - INTERVAL '10 days', NOW()
),
(
  'evt_011',
  'CTF Éthique : Défense Web & Réseau',
  'ctf-ethique-defense-web-reseau',
  'Compétition pédagogique de cybersécurité par équipes de 4 personnes.',
  'comm_cyber_demo', 'Hackathon', 'Salle Polyvalente Numérique (Démo)',
  NOW() + INTERVAL '28 days', NOW() + INTERVAL '28 days' + INTERVAL '6 hours',
  'Tester la détection et la remédiation de vulnérabilités en conditions encadrées.',
  NULL, NULL, NULL,
  0, NULL, 'APPROVED', 'PUBLIC', NULL,
  true, 'usr_admin_demo', NOW() - INTERVAL '6 days', NOW()
),
(
  'evt_012',
  'Atelier Open Data : Budget Participatif & Visualisation',
  'atelier-opendata-budget-visualisation',
  'Proposition d''atelier pratique sur la création de visualisations civiques accessibles au grand public.',
  'comm_civic_demo', 'Atelier pratique', 'Médiathèque Numérique (Démo)',
  NOW() + INTERVAL '35 days', NOW() + INTERVAL '35 days' + INTERVAL '3 hours',
  'Sensibiliser 40 participants à la lecture et la mise en forme de données publiques.',
  NULL, NULL, NULL,
  0, NULL, 'PROPOSE', 'PUBLIC', NULL,
  true, 'usr_admin_demo', NOW() - INTERVAL '3 days', NOW()
),
(
  'evt_013',
  'Session Privée de Coordination des Responsables',
  'session-privee-coordination-responsables',
  'Réunion interne de planification du calendrier trimestriel et des besoins logistiques.',
  'comm_femmes_demo', 'Réunion de coordination', 'Salle Réunion Direction (Démo)',
  NOW() + INTERVAL '10 days', NOW() + INTERVAL '10 days' + INTERVAL '2 hours',
  'Synchroniser les plannings et les conventions des communautés actives.',
  NULL, NULL, NULL,
  0, NULL, 'APPROVED', 'PRIVATE', NULL,
  true, 'usr_admin_demo', NOW() - INTERVAL '5 days', NOW()
)
ON CONFLICT ("id") DO NOTHING;

-- Participations anonymisées (sans collecte superflue de données personnelles)
INSERT INTO "EventParticipant" ("id", "eventId", "participantReference", "ageRange", "attendanceStatus", "createdAt")
VALUES
('part_01', 'evt_001', 'ANON-2026-001', '18-24', 'PRESENT', NOW() - INTERVAL '165 days'),
('part_02', 'evt_001', 'ANON-2026-002', '18-24', 'PRESENT', NOW() - INTERVAL '165 days'),
('part_03', 'evt_001', 'ANON-2026-003', '25-34', 'PRESENT', NOW() - INTERVAL '165 days'),
('part_04', 'evt_001', 'ANON-2026-004', '25-34', 'ABSENT', NOW() - INTERVAL '165 days'),
('part_05', 'evt_002', 'ANON-2026-001', '18-24', 'PRESENT', NOW() - INTERVAL '95 days'),
('part_06', 'evt_002', 'ANON-2026-005', '25-34', 'PRESENT', NOW() - INTERVAL '95 days'),
('part_07', 'evt_002', 'ANON-2026-006', '35-44', 'PRESENT', NOW() - INTERVAL '95 days'),
('part_08', 'evt_004', 'ANON-2026-002', '18-24', 'PRESENT', NOW() - INTERVAL '42 days'),
('part_09', 'evt_004', 'ANON-2026-007', '25-34', 'PRESENT', NOW() - INTERVAL '42 days'),
('part_10', 'evt_006', 'ANON-2026-008', '18-24', 'PRESENT', NOW() - INTERVAL '110 days'),
('part_11', 'evt_006', 'ANON-2026-009', '18-24', 'PRESENT', NOW() - INTERVAL '110 days'),
('part_12', 'evt_007', 'ANON-2026-008', '18-24', 'PRESENT', NOW() - INTERVAL '18 days'),
('part_13', 'evt_008', 'ANON-2026-010', '25-34', 'PRESENT', NOW() - INTERVAL '52 days')
ON CONFLICT ("id") DO NOTHING;

-- Indicateurs d'impact documentés
INSERT INTO "ImpactMetric" (
  "id", "communityId", "eventId", "periodLabel", "metricKey", "metricLabel",
  "value", "unit", "calculationMethod", "recordedAt", "createdAt"
) VALUES
('imp_01', 'comm_pylome_demo', 'evt_002', 'T3 2026', 'participation_rate', 'Taux de présence effective', 92.4, '%', 'Présents déclarés / inscrits confirmés sur les événements terminés', NOW() - INTERVAL '90 days', NOW() - INTERVAL '90 days'),
('imp_02', 'comm_femmes_demo', 'evt_006', 'T3 2026', 'projects_delivered', 'Prototypes web livrés', 14, 'projets', 'Comptage vérifié lors de la restitution finale du bootcamp', NOW() - INTERVAL '105 days', NOW() - INTERVAL '105 days'),
('imp_03', 'comm_civic_demo', 'evt_008', 'T4 2026', 'open_datasets', 'Points numériques cartographiés', 94, 'lieux', 'Validation collective sur le dépôt open data communautaire', NOW() - INTERVAL '48 days', NOW() - INTERVAL '48 days')
ON CONFLICT ("id") DO NOTHING;

-- Rapport institutionnel existant
INSERT INTO "Report" (
  "id", "title", "type", "periodStart", "periodEnd", "communityId",
  "executiveSummary", "contentMarkdown", "metricsSnapshot", "observations", "recommendations",
  "generatedByAI", "createdById", "createdAt"
) VALUES
(
  'rep_demo_q3',
  'Bilan Trimestriel des Communautés Technologiques — T3 2026 (Démo)',
  'QUARTERLY',
  NOW() - INTERVAL '180 days',
  NOW() - INTERVAL '30 days',
  NULL,
  'Sur la période étudiée, 6 communautés technologiques partenaires (jeu de démonstration) ont animé 9 événements réalisés totalisant 489 participations cumulées dans 6 domaines clés.',
  E'# Bilan Trimestriel — NEXORA (Données de démonstration)\n\n## 1. Synthèse exécutive\nLes communautés technologiques de Lomé ont maintenu un rythme soutenu d''ateliers pratiques, de conférences et de bootcamps.\n\n## 2. Points marquants\n- Forte mobilisation sur l''IA responsable et l''inclusion numérique.\n- 100 % des ateliers pratiques disposent d''objectifs mesurables.\n\n## 3. Points de vigilance\n- Suivre de près les conventions arrivant à échéance à 30 et 60 jours.\n- Accompagner la remise des comptes rendus dans les 7 jours suivant chaque événement.',
  '{"totalCommunities":6,"activeCommunities":5,"completedEvents":9,"cumulativeParticipants":489,"activeConventions":4}',
  'Forte adhésion des étudiants et jeunes professionnels de Lomé.',
  'Systématiser la planification des renouvellements de conventions 60 jours avant échéance.',
  false,
  'usr_admin_demo',
  NOW() - INTERVAL '14 days'
)
ON CONFLICT ("id") DO NOTHING;

-- Notifications initiales
INSERT INTO "Notification" (
  "id", "targetRole", "communityId", "category", "title", "message", "resourceUrl", "isRead", "createdAt"
) VALUES
(
  'notif_01', 'ADMIN_INSTITUT', 'comm_cloud_demo', 'CONVENTION_EXPIRING',
  'Convention CONV-2026-CLD-002 à échéance sous 30 jours',
  'La convention « Cycle DevOps, Cloud Souverain & Linux » avec Togo Cloud & DevOps Guild expire dans 20 jours.',
  '/conventions', false, NOW() - INTERVAL '2 days'
),
(
  'notif_02', 'ADMIN_INSTITUT', 'comm_civic_demo', 'EVENT_PROPOSAL',
  'Nouvelle proposition d''événement en attente de validation',
  'OpenData Golfe Lab a proposé « Atelier Open Data : Budget Participatif & Visualisation ».',
  '/events', false, NOW() - INTERVAL '3 days'
),
(
  'notif_03', 'RESPONSABLE_COMMUNAUTE', 'comm_femmes_demo', 'MISSING_REPORT',
  'Compte rendu manquant pour un événement terminé',
  'L''événement « Session Mentorat UI/UX & Accessibilité Web » est terminé depuis 18 jours sans compte rendu enregistré.',
  '/events', false, NOW() - INTERVAL '4 days'
),
(
  'notif_04', 'ADMIN_INSTITUT', 'comm_civic_demo', 'CONVENTION_EXPIRED',
  'Convention CONV-2025-ODG-005 expirée',
  'La convention « Prototype Cartographie Ouverte de Lomé » est arrivée à expiration il y a 12 jours.',
  '/conventions', false, NOW() - INTERVAL '5 days'
)
ON CONFLICT ("id") DO NOTHING;

-- Journaux d'audit initiaux
INSERT INTO "AuditLog" ("id", "userId", "actorEmail", "actorRole", "action", "entityType", "entityId", "metadata", "createdAt")
VALUES
('aud_01', 'usr_admin_demo', 'admin-demo@nexora.local', 'ADMIN_INSTITUT', 'SEED_DEMO_DATASET', 'SYSTEM', 'nexora-demo', '{"note":"Initialisation du jeu de donnees fictif de demonstration"}', NOW() - INTERVAL '14 days'),
('aud_02', 'usr_admin_demo', 'admin-demo@nexora.local', 'ADMIN_INSTITUT', 'REPORT_GENERATED', 'Report', 'rep_demo_q3', '{"type":"QUARTERLY"}', NOW() - INTERVAL '14 days')
ON CONFLICT ("id") DO NOTHING;
