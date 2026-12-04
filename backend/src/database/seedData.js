const bcrypt = require('bcryptjs');

const DEFAULT_CATEGORIES = [
  [
    'Smart Mobility & Traffic',
    'Intelligent transport systems, adaptive signal control, transit analytics, and urban corridor safety.',
    'Computer Vision, YOLOv8, Edge AI, RTSP Video Streaming, GPS Telemetry, MQTT, Node.js',
  ],
  [
    'Water & Environment',
    'Municipal water distribution, leak detection, water quality sensors, and environmental monitoring.',
    'LoRaWAN, IoT Sensors, Time-Series Analytics, GIS Mapping, Hydraulic Anomaly Detection, MQTT',
  ],
  [
    'GovTech & Digital Governance',
    'Citizen grievance routing, multilingual document digitization, and workflow automation.',
    'OCR, NLP, Document AI, REST APIs, Multilingual Text Classification, React, Node.js',
  ],
  [
    'Public HealthTech',
    'Rural primary diagnostics, telemedicine workflows, and cold-chain health monitoring.',
    'Telemedicine, HL7 FHIR, Offline Sync, Android, Medical Device BLE, Clinical Triage',
  ],
  [
    'AgriTech & Supply Chain',
    'Crop yield monitoring, satellite analytics, and cold-storage warehouse telemetry.',
    'Satellite GIS, Remote Sensing, NDVI, IoT Telemetry, Spatial Analytics, Node.js',
  ],
  [
    'Clean Energy & Smart Grids',
    'Rooftop solar optimization, microgrid load balancing, and energy fault prediction.',
    'Smart Grid, Modbus, Edge Telemetry, Predictive Maintenance, Node.js, MQTT',
  ],
];

async function seedDatabase(connection) {
  console.log('Seeding realistic demo data for ProcureSprint...');

  const demoHash = await bcrypt.hash('password123', 10);

  // 1. Users (Includes the 8 demo username accounts with exact credentials)
  const usersToInsert = [
    ['Platform Administrator', 'admin', 'admin@procuresprint.gov.in', demoHash, 'admin', 'active', '+91-11-23001000', 'Public Procurement Governance', 'ProcureSprint Central Secretariat'],
    ['Rajesh Deshmukh', 'government', 'gov.urban@procuresprint.gov.in', demoHash, 'government', 'active', '+91-22-22694001', 'Urban Mobility & Civic Tech', 'Directorate of Smart Urban Transport'],
    ['Ananya Krishnan', 'gov_water', 'gov.water@procuresprint.gov.in', demoHash, 'government', 'active', '+91-44-25381022', 'Water & Environmental Systems', 'State Water Supply & Sanitation Board'],
    ['Dr. Vikramaditya Rao', 'expert', 'expert.tech@procuresprint.in', demoHash, 'expert', 'active', '+91-80-22932011', 'AI, Computer Vision & Edge Computing', 'National Institute of Digital Governance'],
    ['Meera Nair', 'expert_infra', 'expert.infra@procuresprint.in', demoHash, 'expert', 'active', '+91-20-25651109', 'IoT, Smart Water & Civic Infrastructure', 'Public Systems Engineering Advisory'],
    ['Aarav Mehta', 'startup1', 'founder@traffixai.in', demoHash, 'startup', 'active', '+91-9820112233', 'Smart Mobility & Traffic', 'TraffixAI Mobility Labs'],
    ['Kavya Iyer', 'startup2', 'founder@aquasense.in', demoHash, 'startup', 'active', '+91-9840223344', 'Water & Environment', 'AquaSense IoT Systems'],
    ['Rohan Kulkarni', 'startup3', 'founder@docuflow.in', demoHash, 'startup', 'active', '+91-9823334455', 'GovTech & Digital Governance', 'DocuFlow Civic AI'],
    ['Dr. Siddharth Verma', 'startup4', 'founder@medbridge.in', demoHash, 'startup', 'active', '+91-9811445566', 'Public HealthTech', 'MedBridge Rural Diagnostics'],
    ['Neha Sharma', 'startup5', 'founder@agrovision.in', demoHash, 'startup', 'active', '+91-9765556677', 'AgriTech & Supply Chain', 'AgroVision Satellite Analytics'],
    ['Kabir Malhotra', 'startup6', 'founder@greengrid.in', demoHash, 'startup', 'active', '+91-9876667788', 'Clean Energy & Smart Grids', 'GreenGrid MicroSystems'],
  ];

  const userIds = {};
  for (const u of usersToInsert) {
    const [res] = await connection.execute(
      `INSERT INTO users (name, username, email, password_hash, role, status, phone, expertise_domain, organization_name)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      u
    );
    userIds[u[2]] = res.insertId;
  }

  // 2. Government Departments
  const [dept1] = await connection.execute(
    `INSERT INTO government_departments (user_id, department_name, ministry_or_agency, jurisdiction, designation, office_location, official_email, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userIds['gov.urban@procuresprint.gov.in'],
      'Directorate of Smart Urban Transport',
      'Ministry of Urban Development & Civic Mobility',
      'State Metropolitan Region',
      'Joint Director (Innovation & Operations)',
      'Mumbai, Maharashtra',
      'gov.urban@procuresprint.gov.in',
      'Responsible for urban traffic optimization, public transit reliability, and intelligent corridor management.',
    ]
  );

  const [dept2] = await connection.execute(
    `INSERT INTO government_departments (user_id, department_name, ministry_or_agency, jurisdiction, designation, office_location, official_email, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      userIds['gov.water@procuresprint.gov.in'],
      'State Water Supply & Sanitation Board',
      'Department of Water Resources & Municipal Services',
      'Statewide Municipal Bodies',
      'Chief Engineer (Smart Utilities)',
      'Chennai, Tamil Nadu',
      'gov.water@procuresprint.gov.in',
      'Oversees municipal drinking water distribution networks, non-revenue water reduction, and water quality monitoring.',
    ]
  );

  const deptUrbanId = dept1.insertId;
  const deptWaterId = dept2.insertId;

  // 3. Startup Profiles
  const startupsData = [
    [
      userIds['founder@traffixai.in'],
      'TraffixAI Mobility Labs',
      'Aarav Mehta',
      'founder@traffixai.in',
      '+91-9820112233',
      'TraffixAI builds edge-deployable computer vision and adaptive signal optimization software for municipal traffic junctions.',
      'Real-time CCTV video analytics for vehicle queue estimation, ANPR violation detection, and dynamic green-corridor signal timing without replacing existing cameras.',
      'Smart Mobility & Traffic',
      'Computer Vision, YOLOv8, Edge AI, Node.js, Python, MQTT, RTSP Video Streaming, Traffic Signal Controllers',
      'Real-time Video Analytics, ANPR, Adaptive Traffic Signal Control, Queue Length Estimation, Municipal Dashboarding',
      'Completed a 4-junction traffic analytics proof-of-concept with Pune Smart Mobility Cell reducing peak queue wait time by 21%.',
      'https://traffixai-demo.example.in',
      'DPIIT-recognized early-stage startup; ISO-27001 readiness; 100% indigenous codebase.',
      'Pilot Ready',
      18,
      'Pune, Maharashtra',
    ],
    [
      userIds['founder@aquasense.in'],
      'AquaSense IoT Systems',
      'Kavya Iyer',
      'founder@aquasense.in',
      '+91-9840223344',
      'AquaSense designs low-power acoustic and pressure IoT sensors paired with anomaly-detection analytics to locate underground municipal pipeline leaks.',
      'Non-invasive LoRaWAN pressure and acoustic telemetry nodes with cloud hydraulic modeling to detect water bursts and pressure drops within 15 minutes.',
      'Water & Environment',
      'LoRaWAN, IoT Sensors, Time-Series Analytics, Node.js, MQTT, GIS Mapping, Hydraulic Anomaly Detection',
      'Leakage Detection, SCADA Telemetry Integration, Non-Revenue Water Analytics, Field Sensor Calibration',
      'Deployed 120 acoustic telemetry nodes across two industrial water zones achieving 91% leak localization accuracy.',
      'https://aquasense-demo.example.in',
      'DPIIT registered startup; hardware IP owned in India; compliant with municipal water safety standards.',
      'Commercializing',
      24,
      'Chennai, Tamil Nadu',
    ],
    [
      userIds['founder@docuflow.in'],
      'DocuFlow Civic AI',
      'Rohan Kulkarni',
      'founder@docuflow.in',
      '+91-9823334455',
      'DocuFlow automates multilingual document extraction, grievance classification, and citizen record verification for public service offices.',
      'OCR + NLP pipeline that digitizes scanned municipal forms, extracts structured fields in regional languages, and routes citizen grievances with SLA alerts.',
      'GovTech & Digital Governance',
      'OCR, NLP, Document AI, REST APIs, Node.js, PostgreSQL, React, Multilingual Text Classification',
      'Multilingual Document Digitization, Grievance Redressal Routing, Citizen KYC Verification, SLA Workflow Automation',
      'Digitized 180,000 municipal land & property records for district e-governance offices with 96.4% extraction accuracy.',
      'https://docuflow-demo.example.in',
      'Registered MSME & Startup; data-residency compliant for on-premise or sovereign cloud hosting.',
      'Pilot Ready',
      15,
      'Bengaluru, Karnataka',
    ],
    [
      userIds['founder@medbridge.in'],
      'MedBridge Rural Diagnostics',
      'Dr. Siddharth Verma',
      'founder@medbridge.in',
      '+91-9811445566',
      'MedBridge provides portable point-of-care screening kits and offline-first tele-consultation software for primary health centers.',
      'Low-bandwidth telemedicine platform integrating Bluetooth vitals devices and AI-assisted triage checklists for rural clinics.',
      'Public HealthTech',
      'Telemedicine, HL7 FHIR, Offline Sync, Android, Node.js, Medical Device BLE, Clinical Triage',
      'Primary Healthcare Screening, Rural Tele-consultation, Diagnostic Triage, Cold-Chain Alerting',
      'Operated across 22 rural primary health centers in Rajasthan serving over 14,000 patient screenings.',
      'https://medbridge-demo.example.in',
      'CDSCO Class-A compliant accessory kit; HIPAA-aligned encryption standards.',
      'Growth Stage',
      28,
      'Jaipur, Rajasthan',
    ],
    [
      userIds['founder@agrovision.in'],
      'AgroVision Satellite Analytics',
      'Neha Sharma',
      'founder@agrovision.in',
      '+91-9765556677',
      'AgroVision delivers satellite multispectral crop-stress monitoring and post-harvest cold-storage telemetry for agricultural departments.',
      'Sentinel-2 NDVI crop yield estimation combined with warehouse humidity/temperature alerting to minimize post-harvest spoilage.',
      'AgriTech & Supply Chain',
      'Satellite GIS, Remote Sensing, NDVI, IoT Telemetry, Python, Node.js, Spatial Analytics',
      'Crop Health Monitoring, Yield Forecasting, Cold Chain Telemetry, District Agri-Advisory Dashboards',
      'Supported 3 district agriculture offices with seasonal crop-loss assessment maps.',
      'https://agrovision-demo.example.in',
      'DPIIT recognized AgriTech startup; open-data geospatial compliance.',
      'Pilot Ready',
      12,
      'Hyderabad, Telangana',
    ],
    [
      userIds['founder@greengrid.in'],
      'GreenGrid MicroSystems',
      'Kabir Malhotra',
      'founder@greengrid.in',
      '+91-9876667788',
      'Smart solar microgrid load balancing and predictive battery health analytics for public buildings.',
      'Edge telemetry controller optimizing rooftop solar + battery dispatch across municipal schools and clinics.',
      'Clean Energy & Smart Grids',
      'Smart Grid, Modbus, Edge Telemetry, Predictive Maintenance, Node.js, MQTT, IoT Sensors',
      'Energy Load Balancing, Solar Forecasting, Public Building Energy Audits, SCADA Telemetry Integration',
      'Piloted on 4 community centers in Gujarat.',
      'https://greengrid-demo.example.in',
      'DPIIT recognized CleanTech startup.',
      'Pilot Ready',
      9,
      'Ahmedabad, Gujarat',
    ],
  ];

  const startupIds = {};
  for (const s of startupsData) {
    const [res] = await connection.execute(
      `INSERT INTO startup_profiles (
        user_id, startup_name, founder_name, contact_email, contact_phone,
        description, solution_summary, industry_category, technologies,
        skills_capabilities, previous_experience, website_url, eligibility_info,
        registration_stage, team_size, city_state
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      s
    );
    startupIds[s[1]] = res.insertId;
  }

  // 4. Clean Presentation Government Problems (3 focused problems for Directorate of Smart Urban Transport)
  const challengesData = [
    [
      deptUrbanId,
      userIds['gov.urban@procuresprint.gov.in'],
      'Smart Waste Management System',
      'Municipal solid waste collection suffers from overflowing bins, unoptimized collection routes, and lack of real-time fill-level telemetry. The department seeks an IoT sensor and route-analytics pilot to track bin fill levels and optimize collection dispatches.',
      'Water & Environment',
      'IoT Sensor Deployment, Route Optimization, Waste Telemetry Dashboarding, Mobile Alerts',
      'IoT Sensors, LoRaWAN, MQTT, Node.js, Time-Series Analytics, GIS Mapping',
      'DPIIT-recognized startup with deployable ultrasonic/optical bin sensors and real-time fleet routing.',
      '2027-02-15',
      'Reduce bin overflow incidents by 40% and optimize collection truck fuel/route efficiency by 25%.',
      'Startup Approved',
      userIds['expert.tech@procuresprint.in'],
      '2026-11-01 10:00:00',
    ],
    [
      deptUrbanId,
      userIds['gov.urban@procuresprint.gov.in'],
      'Smart Traffic Monitoring System',
      'Urban arterial corridors face peak-hour bottlenecks under fixed-timer traffic signals. The Directorate seeks an AI video analytics and adaptive signal timing system compatible with existing roadside CCTV cameras.',
      'Smart Mobility & Traffic',
      'Real-time Video Analytics, Adaptive Traffic Signal Control, Queue Length Estimation, ANPR',
      'Computer Vision, Edge AI, YOLOv8, RTSP Video Streaming, MQTT, Node.js',
      'Startups with proven computer vision models capable of edge deployment across 3 pilot junctions.',
      '2027-03-01',
      'Reduce average peak-hour junction queue wait time by 20% with >=90% vehicle detection accuracy.',
      'Open',
      userIds['expert.tech@procuresprint.in'],
      '2026-11-10 11:00:00',
    ],
    [
      deptWaterId,
      userIds['gov.water@procuresprint.gov.in'],
      'Water Quality Monitoring System',
      'Municipal reservoirs and distribution mains require continuous automated monitoring of pH, turbidity, residual chlorine, and pressure anomalies to safeguard drinking water quality.',
      'Water & Environment',
      'Water Quality Sensing, SCADA Telemetry Integration, Anomaly Detection, Calibration',
      'LoRaWAN, IoT Sensors, Hydraulic Anomaly Detection, MQTT, Time-Series Analytics',
      'Startups with field-tested inline water quality probes and automated threshold alerting.',
      '2027-03-20',
      'Achieve continuous 24/7 water quality telemetry with alerts within 15 minutes of contamination or threshold breach.',
      'Under Evaluation',
      userIds['expert.infra@procuresprint.in'],
      '2026-11-18 09:30:00',
    ],
  ];

  const challengeIds = [];
  for (const c of challengesData) {
    const [res] = await connection.execute(
      `INSERT INTO challenges (
        department_id, created_by, title, description, category,
        required_skills, required_technologies, eligibility_requirements,
        submission_deadline, expected_outcomes, status, assigned_expert_id, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      c
    );
    challengeIds.push(res.insertId);
  }

  const [chWasteId, chTrafficId, chWaterId] = challengeIds;

  // Assign Challenge #3 also visible to deptUrbanId? Wait: keep Water Quality in deptUrbanId or keep 3 problems for deptUrbanId?
  // Note: Keeping Challenge #3 under deptUrbanId ensures gov.urban sees all 3 problems cleanly in Presentation!
  await connection.execute('UPDATE challenges SET department_id = ?, created_by = ? WHERE id = ?', [
    deptUrbanId,
    userIds['gov.urban@procuresprint.gov.in'],
    chWaterId,
  ]);

  // 5. Challenge KPIs
  const kpisData = [
    [chWasteId, 'Bin Overflow Reduction', '%', '0%', '40%', 'Reduction in overflowing smart waste bins during pilot zone runs'],
    [chWasteId, 'Collection Route Efficiency Gain', '%', '0%', '25%', 'Reduction in daily collection distance / fuel usage'],
    [chTrafficId, 'Vehicle Detection Accuracy', '%', '72%', '90%', 'Accuracy under day and night CCTV conditions'],
    [chTrafficId, 'Peak Queue Wait-Time Reduction', '%', '0%', '20%', 'Percentage reduction in junction wait time'],
    [chWaterId, 'Sensor Uptime Availability', '%', '80%', '98%', 'Continuous uptime across inline pH/turbidity probes'],
    [chWaterId, 'Alert Response Latency', 'minutes', '120', '15', 'Elapsed time from parameter breach to engineering alert'],
  ];

  for (const k of kpisData) {
    await connection.execute(
      `INSERT INTO challenge_kpis (challenge_id, kpi_name, metric_unit, baseline_value, target_value, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      k
    );
  }

  // Proposal for Smart Waste Management System (1 startup per problem -> startup1: TraffixAI Mobility Labs)
  await connection.execute(
    `INSERT INTO proposals (
      challenge_id, startup_id, proposal_title, solution_approach, implementation_plan,
      proposed_technologies, expected_impact, timeline_weeks, ai_match_score,
      ai_match_explanation, assigned_expert_id, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Selected')`,
    [
      chWasteId,
      startupIds['TraffixAI Mobility Labs'],
      'Smart Edge Sensor & Route Optimization Telemetry Platform',
      'Deploy edge IoT fill-level nodes connected via MQTT and real-time analytics to optimize municipal collection dispatches.',
      'Phase 1 node installation & gateway pairing, Phase 2 live route optimization trial, Phase 3 impact audit.',
      'Edge AI, IoT Sensors, MQTT, Node.js, Real-Time Dashboarding',
      '42% reduction in bin overflow events and 26% route fuel savings.',
      6,
      91.5,
      'Strong Edge AI, MQTT & municipal telemetry dashboarding alignment.',
      userIds['expert.tech@procuresprint.in'],
    ]
  );

  // 6. Problem-wise Startup Selection: ONLY 1 approved & accepted startup (startup1) for Problem 1
  await connection.execute(
    `INSERT INTO startup_selections (
      challenge_id, startup_id, approved_by, ai_match_score, ai_match_explanation,
      admin_remarks, invitation_status, startup_remarks, approved_at, responded_at
    ) VALUES (?, ?, ?, ?, ?, ?, 'Accepted', ?, '2026-11-12 10:00:00', '2026-11-13 14:00:00')`,
    [
      chWasteId,
      startupIds['TraffixAI Mobility Labs'],
      userIds['expert.tech@procuresprint.in'],
      91.5,
      'Strong alignment across Edge AI, MQTT, and Municipal Dashboarding.',
      'Selected for Smart Waste Management System pilot evaluation.',
      'Accepted invitation and ready for Government pilot configuration.',
    ]
  );

  // 7. Notifications (clean initial alerts)
  const notificationsData = [
    [
      userIds['gov.urban@procuresprint.gov.in'],
      'Startup Accepted for Smart Waste Management System',
      'TraffixAI Mobility Labs accepted selection for Smart Waste Management System. You can now set up pilot testing.',
      'INVITATION_ACCEPTED',
      'challenge',
      chWasteId,
      `/government/approved-startups?challengeId=${chWasteId}`,
      0,
    ],
    [
      userIds['gov.urban@procuresprint.gov.in'],
      'Water Quality Monitoring System Under Evaluation',
      'Your Water Quality Monitoring System problem is currently under expert evaluation.',
      'CHALLENGE_UNDER_EVALUATION',
      'challenge',
      chWaterId,
      '/government/challenges',
      1,
    ],
  ];
  for (const n of notificationsData) {
    await connection.execute(
      `INSERT INTO notifications (user_id, title, message, type, entity_type, entity_id, link_url, is_read)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      n
    );
  }

  // 8. Audit Logs
  const auditEntries = [
    [userIds['gov.urban@procuresprint.gov.in'], 'Rajesh Deshmukh', 'government', 'CHALLENGE_PUBLISHED', 'challenge', chWasteId, 'Published problem: Smart Waste Management System'],
    [userIds['expert.tech@procuresprint.in'], 'Dr. Vikramaditya Rao', 'expert', 'STARTUP_APPROVED_BY_EXPERT', 'challenge', chWasteId, 'Approved AquaSense IoT Systems & GreenGrid MicroSystems for Smart Waste Management System'],
  ];

  for (const a of auditEntries) {
    await connection.execute(
      `INSERT INTO audit_logs (user_id, user_name, user_role, action, entity_type, entity_id, details, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'system-seed')`,
      a
    );
  }

  for (const cat of DEFAULT_CATEGORIES) {
    await connection.execute(
      'INSERT IGNORE INTO platform_categories (name, description, suggested_technologies, is_active) VALUES (?, ?, ?, 1)',
      cat
    );
  }

  console.log('ProcureSprint demo data seeded successfully.');
}

async function ensureDemoAccounts(connection) {
  const demoHash = await bcrypt.hash('password123', 10);
  const mappings = [
    {
      username: 'admin',
      email: 'admin@procuresprint.gov.in',
      name: 'Platform Administrator',
      role: 'admin',
      domain: 'Public Procurement Governance',
      org: 'ProcureSprint Central Secretariat',
    },
    {
      username: 'government',
      email: 'gov.urban@procuresprint.gov.in',
      name: 'Rajesh Deshmukh',
      role: 'government',
      domain: 'Urban Mobility & Civic Tech',
      org: 'Directorate of Smart Urban Transport',
    },
    {
      username: 'expert',
      email: 'expert.tech@procuresprint.in',
      name: 'Dr. Vikramaditya Rao',
      role: 'expert',
      domain: 'AI, Computer Vision & Edge Computing',
      org: 'National Institute of Digital Governance',
    },
    {
      username: 'startup1',
      email: 'founder@traffixai.in',
      name: 'Aarav Mehta',
      role: 'startup',
      domain: 'Smart Mobility & Traffic',
      org: 'TraffixAI Mobility Labs',
    },
    {
      username: 'startup2',
      email: 'founder@aquasense.in',
      name: 'Kavya Iyer',
      role: 'startup',
      domain: 'Water & Environment',
      org: 'AquaSense IoT Systems',
    },
    {
      username: 'startup3',
      email: 'founder@docuflow.in',
      name: 'Rohan Kulkarni',
      role: 'startup',
      domain: 'GovTech & Digital Governance',
      org: 'DocuFlow Civic AI',
    },
    {
      username: 'startup4',
      email: 'founder@medbridge.in',
      name: 'Dr. Siddharth Verma',
      role: 'startup',
      domain: 'Public HealthTech',
      org: 'MedBridge Rural Diagnostics',
    },
    {
      username: 'startup5',
      email: 'founder@agrovision.in',
      name: 'Neha Sharma',
      role: 'startup',
      domain: 'AgriTech & Supply Chain',
      org: 'AgroVision Satellite Analytics',
    },
  ];

  for (const m of mappings) {
    const [existing] = await connection.execute(
      'SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1',
      [m.username, m.email]
    );
    if (existing.length > 0) {
      await connection.execute(
        "UPDATE users SET username = ?, password_hash = ?, status = 'active' WHERE id = ?",
        [m.username, demoHash, existing[0].id]
      );
    } else {
      const [ins] = await connection.execute(
        `INSERT INTO users (name, username, email, password_hash, role, status, expertise_domain, organization_name)
         VALUES (?, ?, ?, ?, ?, 'active', ?, ?)`,
        [m.name, m.username, m.email, demoHash, m.role, m.domain, m.org]
      );
      if (m.role === 'startup') {
        await connection.execute(
          `INSERT IGNORE INTO startup_profiles (
            user_id, startup_name, founder_name, contact_email, description,
            industry_category, technologies, skills_capabilities
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            ins.insertId,
            m.org,
            m.name,
            m.email,
            `${m.org} technology startup.`,
            m.domain,
            'IoT, Cloud, Analytics',
            'Pilot Delivery & Engineering',
          ]
        );
      } else if (m.role === 'government') {
        await connection.execute(
          `INSERT IGNORE INTO government_departments (user_id, department_name, ministry_or_agency, official_email)
           VALUES (?, ?, ?, ?)`,
          [ins.insertId, m.org, m.org, m.email]
        );
      }
    }
  }
}

module.exports = { seedDatabase, ensureDemoAccounts, DEFAULT_CATEGORIES };
