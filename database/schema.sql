-- ProcureSprint MySQL Database Schema
-- Government Innovation & Startup Procurement Platform

CREATE DATABASE IF NOT EXISTS procuresprint_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE procuresprint_db;

-- 1. Users & Roles
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  username VARCHAR(80) NULL UNIQUE,
  email VARCHAR(180) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('government', 'startup', 'expert', 'admin') NOT NULL,
  status ENUM('pending', 'active', 'rejected', 'suspended') NOT NULL DEFAULT 'active',
  phone VARCHAR(40) NULL,
  expertise_domain VARCHAR(200) NULL,
  organization_name VARCHAR(200) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_users_role (role),
  INDEX idx_users_status (status)
) ENGINE=InnoDB;

-- 2. Government Departments
CREATE TABLE IF NOT EXISTS government_departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  department_name VARCHAR(200) NOT NULL,
  ministry_or_agency VARCHAR(200) NOT NULL,
  jurisdiction VARCHAR(120) DEFAULT 'State / National',
  designation VARCHAR(150) NULL,
  office_location VARCHAR(180) NULL,
  official_email VARCHAR(180) NULL,
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_dept_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Startup Profiles
CREATE TABLE IF NOT EXISTS startup_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  startup_name VARCHAR(200) NOT NULL,
  founder_name VARCHAR(150) NOT NULL,
  contact_email VARCHAR(180) NOT NULL,
  contact_phone VARCHAR(40) NULL,
  description TEXT NOT NULL,
  solution_summary TEXT NULL,
  industry_category VARCHAR(120) NOT NULL,
  technologies TEXT NOT NULL,
  skills_capabilities TEXT NOT NULL,
  previous_experience TEXT NULL,
  website_url VARCHAR(255) NULL,
  eligibility_info TEXT NULL,
  registration_stage VARCHAR(100) DEFAULT 'Growth / Pilot Ready',
  team_size INT DEFAULT 10,
  city_state VARCHAR(150) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_startup_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_startup_category (industry_category)
) ENGINE=InnoDB;

-- 4. Government Problems / Challenges
CREATE TABLE IF NOT EXISTS challenges (
  id INT AUTO_INCREMENT PRIMARY KEY,
  department_id INT NOT NULL,
  created_by INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(120) NOT NULL,
  required_skills TEXT NOT NULL,
  required_technologies TEXT NOT NULL,
  eligibility_requirements TEXT NOT NULL,
  submission_deadline DATE NOT NULL,
  expected_outcomes TEXT NOT NULL,
  status ENUM('Draft', 'Pending Approval', 'Open', 'Under Evaluation', 'Startup Approved', 'Published', 'Rejected', 'Closed', 'Completed') NOT NULL DEFAULT 'Pending Approval',
  assigned_expert_id INT NULL,
  admin_review_remarks TEXT NULL,
  published_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_challenge_dept FOREIGN KEY (department_id) REFERENCES government_departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_challenge_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_challenge_expert FOREIGN KEY (assigned_expert_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_challenge_status (status),
  INDEX idx_challenge_category (category)
) ENGINE=InnoDB;

-- 5. Challenge KPIs
CREATE TABLE IF NOT EXISTS challenge_kpis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  kpi_name VARCHAR(180) NOT NULL,
  metric_unit VARCHAR(60) NOT NULL,
  baseline_value VARCHAR(80) NULL,
  target_value VARCHAR(80) NOT NULL,
  description TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_kpi_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 6. Admin Startup Approvals & Startup Selection Invitations
CREATE TABLE IF NOT EXISTS startup_selections (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  startup_id INT NOT NULL,
  approved_by INT NOT NULL,
  ai_match_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  ai_match_explanation TEXT NULL,
  admin_remarks TEXT NULL,
  invitation_status ENUM('Pending', 'Accepted', 'Rejected') NOT NULL DEFAULT 'Pending',
  startup_remarks TEXT NULL,
  approved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  responded_at DATETIME NULL,
  UNIQUE KEY uq_selection_challenge_startup (challenge_id, startup_id),
  CONSTRAINT fk_sel_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  CONSTRAINT fk_sel_startup FOREIGN KEY (startup_id) REFERENCES startup_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_sel_admin FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Startup Proposals
CREATE TABLE IF NOT EXISTS proposals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  startup_id INT NOT NULL,
  proposal_title VARCHAR(255) NOT NULL,
  solution_approach TEXT NOT NULL,
  implementation_plan TEXT NOT NULL,
  proposed_technologies TEXT NOT NULL,
  expected_impact TEXT NOT NULL,
  timeline_weeks INT NOT NULL DEFAULT 8,
  ai_match_score DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  ai_match_explanation TEXT NULL,
  assigned_expert_id INT NULL,
  status ENUM('Submitted', 'Under Review', 'Evaluated', 'Selected', 'Rejected') NOT NULL DEFAULT 'Submitted',
  selection_remarks TEXT NULL,
  selected_by INT NULL,
  selected_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_challenge_startup (challenge_id, startup_id),
  CONSTRAINT fk_proposal_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  CONSTRAINT fk_proposal_startup FOREIGN KEY (startup_id) REFERENCES startup_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_proposal_expert FOREIGN KEY (assigned_expert_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_proposal_selector FOREIGN KEY (selected_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_proposal_status (status)
) ENGINE=InnoDB;

-- 8. Expert Evaluations
CREATE TABLE IF NOT EXISTS expert_evaluations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  proposal_id INT NOT NULL,
  expert_id INT NOT NULL,
  technical_feasibility TINYINT NOT NULL,
  innovation_score TINYINT NOT NULL,
  challenge_relevance TINYINT NOT NULL,
  implementation_capability TINYINT NOT NULL,
  expected_impact TINYINT NOT NULL,
  overall_score DECIMAL(4,2) NOT NULL,
  remarks TEXT NOT NULL,
  recommendation ENUM('Strongly Recommend', 'Recommend', 'Conditional', 'Do Not Recommend') NOT NULL,
  evaluated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_proposal_expert (proposal_id, expert_id),
  CONSTRAINT fk_eval_proposal FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE CASCADE,
  CONSTRAINT fk_eval_expert FOREIGN KEY (expert_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. Pilot Projects (Controlled Pilot Testing)
CREATE TABLE IF NOT EXISTS pilot_projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  challenge_id INT NOT NULL,
  proposal_id INT NULL UNIQUE,
  selection_id INT NULL UNIQUE,
  startup_id INT NOT NULL,
  department_id INT NOT NULL,
  assigned_expert_id INT NULL,
  pilot_title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  scope TEXT NOT NULL,
  duration_days INT NOT NULL DEFAULT 60,
  pilot_duration_label VARCHAR(80) NULL,
  total_milestones_planned INT NOT NULL DEFAULT 4,
  approved_budget DECIMAL(14,2) NOT NULL DEFAULT 0.00,
  expected_outcomes TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  milestone_plan_status ENUM('Not Started', 'Submitted for Government Approval', 'Changes Requested', 'Approved') NOT NULL DEFAULT 'Not Started',
  plan_submitted_at DATETIME NULL,
  plan_reviewed_by INT NULL,
  plan_reviewed_at DATETIME NULL,
  plan_review_remarks TEXT NULL,
  status ENUM(
    'Pending',
    'Awaiting Expert Review',
    'Awaiting Expert Milestone Planning',
    'Awaiting Expert Milestone Plan',
    'Awaiting Government Plan Approval',
    'Changes Requested',
    'Approved - Ready to Start',
    'In Progress',
    'Under Validation',
    'Completed',
    'Halted'
  ) NOT NULL DEFAULT 'Awaiting Expert Review',
  created_by INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pilot_challenge FOREIGN KEY (challenge_id) REFERENCES challenges(id) ON DELETE CASCADE,
  CONSTRAINT fk_pilot_proposal FOREIGN KEY (proposal_id) REFERENCES proposals(id) ON DELETE SET NULL,
  CONSTRAINT fk_pilot_selection FOREIGN KEY (selection_id) REFERENCES startup_selections(id) ON DELETE CASCADE,
  CONSTRAINT fk_pilot_startup FOREIGN KEY (startup_id) REFERENCES startup_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_pilot_dept FOREIGN KEY (department_id) REFERENCES government_departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_pilot_expert FOREIGN KEY (assigned_expert_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_pilot_plan_reviewer FOREIGN KEY (plan_reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_pilot_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Sequential Pilot Milestones
CREATE TABLE IF NOT EXISTS pilot_milestones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pilot_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  tasks_activities TEXT NULL,
  technical_requirements TEXT NULL,
  expected_deliverables TEXT NULL,
  start_date DATE NULL,
  due_date DATE NOT NULL,
  payment_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  completion_requirements TEXT NULL,
  evaluation_criteria TEXT NULL,
  expert_instructions TEXT NULL,
  sequence_order INT NOT NULL DEFAULT 1,
  status ENUM(
    'Locked',
    'Active',
    'In Progress',
    'Submitted for Expert Review',
    'Submitted for Admin Review',
    'Approved by Expert',
    'Approved by Admin',
    'Rejected',
    'Completed'
  ) NOT NULL DEFAULT 'Locked',
  progress_percent INT NOT NULL DEFAULT 0,
  started_at DATETIME NULL,
  admin_reviewed_by INT NULL,
  admin_reviewed_at DATETIME NULL,
  admin_remarks TEXT NULL,
  unlocked_at DATETIME NULL,
  completed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_milestone_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_milestone_admin_reviewer FOREIGN KEY (admin_reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_milestone_pilot_seq (pilot_id, sequence_order)
) ENGINE=InnoDB;

-- 10b. Pilot Configuration & Milestone Plan Revision History
CREATE TABLE IF NOT EXISTS pilot_plan_revisions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pilot_id INT NOT NULL,
  action_type ENUM('Pilot Configured', 'Plan Submitted', 'Changes Requested', 'Plan Approved') NOT NULL,
  actor_id INT NOT NULL,
  actor_role ENUM('government', 'expert', 'admin') NOT NULL,
  remarks TEXT NULL,
  milestone_snapshot LONGTEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ppr_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_ppr_actor FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_ppr_pilot (pilot_id, created_at)
) ENGINE=InnoDB;

-- 11. Evidence Submissions
CREATE TABLE IF NOT EXISTS evidence_submissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  milestone_id INT NOT NULL,
  pilot_id INT NOT NULL,
  submitted_by INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  summary TEXT NOT NULL,
  test_methodology TEXT NULL,
  observations TEXT NULL,
  completion_remarks TEXT NULL,
  artifact_url VARCHAR(500) NULL,
  attachment_path VARCHAR(500) NULL,
  verification_status ENUM('Submitted', 'Approved by Expert', 'Approved by Admin', 'Rejected') NOT NULL DEFAULT 'Submitted',
  reviewer_remarks TEXT NULL,
  verified_by INT NULL,
  verified_at DATETIME NULL,
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_evidence_milestone FOREIGN KEY (milestone_id) REFERENCES pilot_milestones(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_evidence_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 12. Milestone Payment Authorizations (Prototype record only, no external gateway)
CREATE TABLE IF NOT EXISTS milestone_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pilot_id INT NOT NULL,
  milestone_id INT NOT NULL UNIQUE,
  startup_id INT NOT NULL,
  department_id INT NOT NULL,
  payment_reference VARCHAR(80) NOT NULL UNIQUE,
  amount DECIMAL(12,2) NOT NULL,
  payment_status ENUM(
    'Pending Authorization',
    'Payment Generated',
    'Payment Released',
    'Payment Failed',
    'No Payment Applicable'
  ) NOT NULL DEFAULT 'Pending Authorization',
  authorized_by INT NULL,
  authorized_at DATETIME NULL,
  remarks TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_pay_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_milestone FOREIGN KEY (milestone_id) REFERENCES pilot_milestones(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_startup FOREIGN KEY (startup_id) REFERENCES startup_profiles(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_dept FOREIGN KEY (department_id) REFERENCES government_departments(id) ON DELETE CASCADE,
  CONSTRAINT fk_pay_authorizer FOREIGN KEY (authorized_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 13. Notifications
CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(60) NOT NULL,
  entity_type VARCHAR(60) NULL,
  entity_id INT NULL,
  link_url VARCHAR(255) NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_notif_user_read (user_id, is_read, created_at)
) ENGINE=InnoDB;

-- 14. KPI Results
CREATE TABLE IF NOT EXISTS kpi_results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pilot_id INT NOT NULL,
  challenge_kpi_id INT NULL,
  kpi_name VARCHAR(180) NOT NULL,
  metric_unit VARCHAR(60) NOT NULL,
  target_value VARCHAR(80) NOT NULL,
  achieved_value VARCHAR(80) NULL,
  achievement_percentage DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  evidence_notes TEXT NULL,
  validation_status ENUM('Pending', 'Submitted', 'Verified', 'Rejected') NOT NULL DEFAULT 'Pending',
  expert_remarks TEXT NULL,
  submitted_by INT NULL,
  validated_by INT NULL,
  validated_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_kpi_res_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_kpi_res_ckpi FOREIGN KEY (challenge_kpi_id) REFERENCES challenge_kpis(id) ON DELETE SET NULL,
  CONSTRAINT fk_kpi_res_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_kpi_res_validator FOREIGN KEY (validated_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 15. Scale-up Decisions
CREATE TABLE IF NOT EXISTS scale_up_decisions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  pilot_id INT NOT NULL UNIQUE,
  decision ENUM('Approved for Scale-up', 'Requires Further Improvement', 'Not Approved') NOT NULL,
  remarks TEXT NOT NULL,
  next_steps_note TEXT NULL,
  decided_by INT NOT NULL,
  decided_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_scale_pilot FOREIGN KEY (pilot_id) REFERENCES pilot_projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_scale_decider FOREIGN KEY (decided_by) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 16. Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NULL,
  user_name VARCHAR(150) NULL,
  user_role VARCHAR(40) NULL,
  action VARCHAR(120) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id INT NULL,
  details TEXT NOT NULL,
  ip_address VARCHAR(60) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_audit_action (action),
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB;

-- 17. Public Contact Inquiries
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(180) NOT NULL,
  organization VARCHAR(200) NULL,
  role_type VARCHAR(80) NULL,
  subject VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 18. Password Reset Tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token_hash VARCHAR(128) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reset_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_reset_token (token_hash)
) ENGINE=InnoDB;

-- 19. Platform Categories & Technology Fields
CREATE TABLE IF NOT EXISTS platform_categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL UNIQUE,
  description TEXT NULL,
  suggested_technologies TEXT NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 20. Persistent Uploaded Files (DB-backed so uploads survive container restarts)
CREATE TABLE IF NOT EXISTS uploaded_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  filename VARCHAR(255) NOT NULL UNIQUE,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL DEFAULT 'application/octet-stream',
  size_bytes INT NOT NULL DEFAULT 0,
  data LONGBLOB NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;
