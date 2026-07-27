export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      design_requests: {
        Row: {
          budget_range: string | null
          complexity: string | null
          created_at: string
          description: string | null
          desired_date: string | null
          file_names: string[]
          homeowner_id: string
          id: string
          info_notes: string | null
          project_type: string | null
          readiness_score: number
          status: Database["public"]["Enums"]["design_request_status"]
          updated_at: string
        }
        Insert: {
          budget_range?: string | null
          complexity?: string | null
          created_at?: string
          description?: string | null
          desired_date?: string | null
          file_names?: string[]
          homeowner_id: string
          id?: string
          info_notes?: string | null
          project_type?: string | null
          readiness_score?: number
          status?: Database["public"]["Enums"]["design_request_status"]
          updated_at?: string
        }
        Update: {
          budget_range?: string | null
          complexity?: string | null
          created_at?: string
          description?: string | null
          desired_date?: string | null
          file_names?: string[]
          homeowner_id?: string
          id?: string
          info_notes?: string | null
          project_type?: string | null
          readiness_score?: number
          status?: Database["public"]["Enums"]["design_request_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_requests_homeowner_id_fkey"
            columns: ["homeowner_id"]
            isOneToOne: false
            referencedRelation: "homeowners"
            referencedColumns: ["id"]
          },
        ]
      }
      homeowners: {
        Row: {
          address: string | null
          created_at: string
          email: string
          id: string
          name: string
          phone: string | null
          updated_at: string
          user_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          phone?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      jurisdiction_templates: {
        Row: {
          automation_available: boolean
          business_tax_receipt_required: boolean
          close_out_requirements: string | null
          created_at: string
          fee_checkpoints: Json
          id: string
          inspection_sequence: Json
          insurance_requirements: string | null
          jurisdiction_id: string
          name: string
          notes: string | null
          permit_expiration_days: number | null
          permit_type: Database["public"]["Enums"]["permit_type"]
          registration_requirements: string | null
          required_application_documents: string[]
          required_contractor_licenses: string[]
          required_engineering_documents: string[]
          required_forms: string[]
          typical_review_days: number | null
          updated_at: string
        }
        Insert: {
          automation_available?: boolean
          business_tax_receipt_required?: boolean
          close_out_requirements?: string | null
          created_at?: string
          fee_checkpoints?: Json
          id?: string
          inspection_sequence?: Json
          insurance_requirements?: string | null
          jurisdiction_id: string
          name: string
          notes?: string | null
          permit_expiration_days?: number | null
          permit_type: Database["public"]["Enums"]["permit_type"]
          registration_requirements?: string | null
          required_application_documents?: string[]
          required_contractor_licenses?: string[]
          required_engineering_documents?: string[]
          required_forms?: string[]
          typical_review_days?: number | null
          updated_at?: string
        }
        Update: {
          automation_available?: boolean
          business_tax_receipt_required?: boolean
          close_out_requirements?: string | null
          created_at?: string
          fee_checkpoints?: Json
          id?: string
          inspection_sequence?: Json
          insurance_requirements?: string | null
          jurisdiction_id?: string
          name?: string
          notes?: string | null
          permit_expiration_days?: number | null
          permit_type?: Database["public"]["Enums"]["permit_type"]
          registration_requirements?: string | null
          required_application_documents?: string[]
          required_contractor_licenses?: string[]
          required_engineering_documents?: string[]
          required_forms?: string[]
          typical_review_days?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jurisdiction_templates_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
        ]
      }
      jurisdictions: {
        Row: {
          address: string | null
          automation_available: boolean
          contact_email: string | null
          contact_name: string | null
          contact_phone: string | null
          created_at: string
          id: string
          name: string
          notes: string | null
          portal_url: string | null
          region: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          automation_available?: boolean
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          portal_url?: string | null
          region?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          automation_available?: boolean
          contact_email?: string | null
          contact_name?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          portal_url?: string | null
          region?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          payload: Json
          project_id: string | null
          read_at: string | null
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          payload?: Json
          project_id?: string | null
          read_at?: string | null
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          payload?: Json
          project_id?: string | null
          read_at?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      permit_corrections: {
        Row: {
          created_at: string
          description: string
          id: string
          notes: string | null
          permit_id: string
          requested_at: string
          resolved_at: string | null
          resubmitted_at: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          notes?: string | null
          permit_id: string
          requested_at?: string
          resolved_at?: string | null
          resubmitted_at?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          notes?: string | null
          permit_id?: string
          requested_at?: string
          resolved_at?: string | null
          resubmitted_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permit_corrections_permit_id_fkey"
            columns: ["permit_id"]
            isOneToOne: false
            referencedRelation: "permits"
            referencedColumns: ["id"]
          },
        ]
      }
      permit_documents: {
        Row: {
          created_at: string
          id: string
          kind: string
          original_name: string | null
          permit_id: string
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          original_name?: string | null
          permit_id: string
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          original_name?: string | null
          permit_id?: string
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "permit_documents_permit_id_fkey"
            columns: ["permit_id"]
            isOneToOne: false
            referencedRelation: "permits"
            referencedColumns: ["id"]
          },
        ]
      }
      permit_fees: {
        Row: {
          amount: number
          created_at: string
          due_date: string | null
          fee_type: Database["public"]["Enums"]["permit_fee_type"]
          id: string
          notes: string | null
          paid: boolean
          paid_date: string | null
          permit_id: string
          phase: Database["public"]["Enums"]["permit_fee_phase"]
          receipt_path: string | null
          responsible_party: string | null
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          due_date?: string | null
          fee_type: Database["public"]["Enums"]["permit_fee_type"]
          id?: string
          notes?: string | null
          paid?: boolean
          paid_date?: string | null
          permit_id: string
          phase: Database["public"]["Enums"]["permit_fee_phase"]
          receipt_path?: string | null
          responsible_party?: string | null
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_date?: string | null
          fee_type?: Database["public"]["Enums"]["permit_fee_type"]
          id?: string
          notes?: string | null
          paid?: boolean
          paid_date?: string | null
          permit_id?: string
          phase?: Database["public"]["Enums"]["permit_fee_phase"]
          receipt_path?: string | null
          responsible_party?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permit_fees_permit_id_fkey"
            columns: ["permit_id"]
            isOneToOne: false
            referencedRelation: "permits"
            referencedColumns: ["id"]
          },
        ]
      }
      permit_inspections: {
        Row: {
          correction_required: boolean
          created_at: string
          failed_date: string | null
          failure_notes: string | null
          id: string
          inspection_number: string | null
          inspection_type: string
          inspector_notes: string | null
          passed_date: string | null
          permit_id: string
          reinspection_of: string | null
          report_path: string | null
          required: boolean
          result: Database["public"]["Enums"]["permit_inspection_result"]
          scheduled_date: string | null
          sequence: number
          updated_at: string
        }
        Insert: {
          correction_required?: boolean
          created_at?: string
          failed_date?: string | null
          failure_notes?: string | null
          id?: string
          inspection_number?: string | null
          inspection_type: string
          inspector_notes?: string | null
          passed_date?: string | null
          permit_id: string
          reinspection_of?: string | null
          report_path?: string | null
          required?: boolean
          result?: Database["public"]["Enums"]["permit_inspection_result"]
          scheduled_date?: string | null
          sequence?: number
          updated_at?: string
        }
        Update: {
          correction_required?: boolean
          created_at?: string
          failed_date?: string | null
          failure_notes?: string | null
          id?: string
          inspection_number?: string | null
          inspection_type?: string
          inspector_notes?: string | null
          passed_date?: string | null
          permit_id?: string
          reinspection_of?: string | null
          report_path?: string | null
          required?: boolean
          result?: Database["public"]["Enums"]["permit_inspection_result"]
          scheduled_date?: string | null
          sequence?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permit_inspections_permit_id_fkey"
            columns: ["permit_id"]
            isOneToOne: false
            referencedRelation: "permits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permit_inspections_reinspection_of_fkey"
            columns: ["reinspection_of"]
            isOneToOne: false
            referencedRelation: "permit_inspections"
            referencedColumns: ["id"]
          },
        ]
      }
      permits: {
        Row: {
          action_owner: string | null
          cancelled_at: string | null
          closed_at: string | null
          confidence: number | null
          contractor: string | null
          coordinator_id: string | null
          created_at: string
          engineer: string | null
          expiration_date: string | null
          homeowner_id: string
          id: string
          issue_date: string | null
          jurisdiction_id: string | null
          last_checked_at: string | null
          last_update_source: Database["public"]["Enums"]["permit_update_source"]
          needs_human_review: boolean
          notes: string | null
          paused_at: string | null
          permit_number: string | null
          permit_type: Database["public"]["Enums"]["permit_type"]
          project_id: string
          property_address: string | null
          raw_status_text: string | null
          stage: Database["public"]["Enums"]["permit_stage"]
          stage_entered_at: string
          status_bucket: Database["public"]["Enums"]["permit_status_bucket"]
          submission_date: string | null
          template_id: string | null
          updated_at: string
        }
        Insert: {
          action_owner?: string | null
          cancelled_at?: string | null
          closed_at?: string | null
          confidence?: number | null
          contractor?: string | null
          coordinator_id?: string | null
          created_at?: string
          engineer?: string | null
          expiration_date?: string | null
          homeowner_id: string
          id?: string
          issue_date?: string | null
          jurisdiction_id?: string | null
          last_checked_at?: string | null
          last_update_source?: Database["public"]["Enums"]["permit_update_source"]
          needs_human_review?: boolean
          notes?: string | null
          paused_at?: string | null
          permit_number?: string | null
          permit_type: Database["public"]["Enums"]["permit_type"]
          project_id: string
          property_address?: string | null
          raw_status_text?: string | null
          stage?: Database["public"]["Enums"]["permit_stage"]
          stage_entered_at?: string
          status_bucket?: Database["public"]["Enums"]["permit_status_bucket"]
          submission_date?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Update: {
          action_owner?: string | null
          cancelled_at?: string | null
          closed_at?: string | null
          confidence?: number | null
          contractor?: string | null
          coordinator_id?: string | null
          created_at?: string
          engineer?: string | null
          expiration_date?: string | null
          homeowner_id?: string
          id?: string
          issue_date?: string | null
          jurisdiction_id?: string | null
          last_checked_at?: string | null
          last_update_source?: Database["public"]["Enums"]["permit_update_source"]
          needs_human_review?: boolean
          notes?: string | null
          paused_at?: string | null
          permit_number?: string | null
          permit_type?: Database["public"]["Enums"]["permit_type"]
          project_id?: string
          property_address?: string | null
          raw_status_text?: string | null
          stage?: Database["public"]["Enums"]["permit_stage"]
          stage_entered_at?: string
          status_bucket?: Database["public"]["Enums"]["permit_status_bucket"]
          submission_date?: string | null
          template_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "permits_homeowner_id_fkey"
            columns: ["homeowner_id"]
            isOneToOne: false
            referencedRelation: "homeowners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permits_jurisdiction_id_fkey"
            columns: ["jurisdiction_id"]
            isOneToOne: false
            referencedRelation: "jurisdictions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permits_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permits_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "jurisdiction_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      project_events: {
        Row: {
          actor_id: string | null
          actor_label: string | null
          created_at: string
          id: string
          payload: Json
          project_id: string | null
          request_id: string | null
          type: string
        }
        Insert: {
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          id?: string
          payload?: Json
          project_id?: string | null
          request_id?: string | null
          type: string
        }
        Update: {
          actor_id?: string | null
          actor_label?: string | null
          created_at?: string
          id?: string
          payload?: Json
          project_id?: string | null
          request_id?: string | null
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "project_events_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_events_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "design_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      project_files: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["file_kind"]
          original_name: string | null
          project_id: string
          storage_path: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["file_kind"]
          original_name?: string | null
          project_id: string
          storage_path: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["file_kind"]
          original_name?: string | null
          project_id?: string
          storage_path?: string
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_files_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          address: string | null
          archived_at: string | null
          assigned_designer: string | null
          assigned_sales: string | null
          claimed_by: string | null
          complexity: string | null
          created_at: string
          due_date: string | null
          files_count: number
          homeowner_id: string
          id: string
          number: string
          priority: string
          project_type: string | null
          readiness_score: number
          request_id: string | null
          status: Database["public"]["Enums"]["project_status"]
          title: string
          updated_at: string
        }
        Insert: {
          address?: string | null
          archived_at?: string | null
          assigned_designer?: string | null
          assigned_sales?: string | null
          claimed_by?: string | null
          complexity?: string | null
          created_at?: string
          due_date?: string | null
          files_count?: number
          homeowner_id: string
          id?: string
          number: string
          priority?: string
          project_type?: string | null
          readiness_score?: number
          request_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          title: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          archived_at?: string | null
          assigned_designer?: string | null
          assigned_sales?: string | null
          claimed_by?: string | null
          complexity?: string | null
          created_at?: string
          due_date?: string | null
          files_count?: number
          homeowner_id?: string
          id?: string
          number?: string
          priority?: string
          project_type?: string | null
          readiness_score?: number
          request_id?: string | null
          status?: Database["public"]["Enums"]["project_status"]
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_homeowner_id_fkey"
            columns: ["homeowner_id"]
            isOneToOne: false
            referencedRelation: "homeowners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "projects_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "design_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      proposals: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          decided_at: string | null
          id: string
          notes: string | null
          project_id: string
          sent_at: string | null
          status: Database["public"]["Enums"]["proposal_status"]
          updated_at: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          notes?: string | null
          project_id: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          decided_at?: string | null
          id?: string
          notes?: string | null
          project_id?: string
          sent_at?: string | null
          status?: Database["public"]["Enums"]["proposal_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposals_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      webhook_deliveries: {
        Row: {
          attempts: number
          created_at: string
          delivered_at: string | null
          endpoint_id: string
          event_id: string | null
          event_type: string
          id: string
          last_response: string | null
          next_retry_at: string | null
          payload: Json
          status: string
        }
        Insert: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          endpoint_id: string
          event_id?: string | null
          event_type: string
          id?: string
          last_response?: string | null
          next_retry_at?: string | null
          payload: Json
          status?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          delivered_at?: string | null
          endpoint_id?: string
          event_id?: string | null
          event_type?: string
          id?: string
          last_response?: string | null
          next_retry_at?: string | null
          payload?: Json
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_deliveries_endpoint_id_fkey"
            columns: ["endpoint_id"]
            isOneToOne: false
            referencedRelation: "webhook_endpoints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "webhook_deliveries_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "project_events"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_endpoints: {
        Row: {
          active: boolean
          created_at: string
          description: string | null
          events: string[]
          id: string
          secret: string
          url: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          description?: string | null
          events?: string[]
          id?: string
          secret: string
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          description?: string | null
          events?: string[]
          id?: string
          secret?: string
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_user_has_any_role: {
        Args: { _roles: Database["public"]["Enums"]["app_role"][] }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      permit_stage_bucket: {
        Args: { _stage: Database["public"]["Enums"]["permit_stage"] }
        Returns: Database["public"]["Enums"]["permit_status_bucket"]
      }
    }
    Enums: {
      app_role: "homeowner" | "designer" | "sales" | "admin"
      design_request_status:
        | "draft"
        | "submitted"
        | "info_requested"
        | "converted"
      file_kind:
        | "survey"
        | "house_photo"
        | "backyard_photo"
        | "sketch"
        | "inspiration"
        | "attachment"
        | "final_design"
        | "engineering"
      permit_fee_phase:
        | "pre_submission"
        | "during_review"
        | "pre_issuance"
        | "renewal_reinspection"
      permit_fee_type:
        | "registration"
        | "engineering"
        | "application"
        | "plan_review"
        | "resubmittal"
        | "impact"
        | "issuance"
        | "renewal"
        | "inspection"
        | "other"
      permit_inspection_result:
        | "pending"
        | "passed"
        | "failed"
        | "cancelled"
        | "waived"
      permit_stage:
        | "jurisdiction_not_assigned"
        | "contractor_registration_required"
        | "contractor_registration_in_progress"
        | "jurisdiction_registration_complete"
        | "engineering_not_ordered"
        | "engineering_pending"
        | "engineering_corrections_required"
        | "engineering_complete"
        | "application_being_prepared"
        | "ready_for_submission"
        | "application_submitted"
        | "submission_received"
        | "submission_accepted"
        | "under_plan_review"
        | "corrections_requested"
        | "corrections_being_prepared"
        | "corrections_resubmitted"
        | "application_or_review_fees_due"
        | "approved"
        | "issuance_fees_due"
        | "ready_to_issue"
        | "permit_issued"
        | "construction_and_inspection_phase"
        | "final_inspection_pending"
        | "ready_for_close_out"
        | "closed_out"
        | "on_hold"
        | "denied"
        | "cancelled"
        | "expired"
        | "renewal_required"
        | "completed_by_another_contractor"
      permit_status_bucket:
        | "red"
        | "orange"
        | "yellow"
        | "blue"
        | "green"
        | "gray"
      permit_type:
        | "pool"
        | "screen_enclosure"
        | "electrical"
        | "plumbing"
        | "gas"
        | "deck"
        | "retaining_wall"
        | "demolition"
        | "other"
      permit_update_source:
        | "manual"
        | "jurisdiction_api"
        | "webhook"
        | "email_parse"
        | "browser_automation"
      project_status:
        | "draft"
        | "waiting_for_designer"
        | "in_progress"
        | "design_complete"
        | "proposal_sent"
        | "accepted"
        | "rejected"
        | "closed"
        | "archived"
        | "info_requested"
      proposal_status: "draft" | "sent" | "accepted" | "rejected"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["homeowner", "designer", "sales", "admin"],
      design_request_status: [
        "draft",
        "submitted",
        "info_requested",
        "converted",
      ],
      file_kind: [
        "survey",
        "house_photo",
        "backyard_photo",
        "sketch",
        "inspiration",
        "attachment",
        "final_design",
        "engineering",
      ],
      permit_fee_phase: [
        "pre_submission",
        "during_review",
        "pre_issuance",
        "renewal_reinspection",
      ],
      permit_fee_type: [
        "registration",
        "engineering",
        "application",
        "plan_review",
        "resubmittal",
        "impact",
        "issuance",
        "renewal",
        "inspection",
        "other",
      ],
      permit_inspection_result: [
        "pending",
        "passed",
        "failed",
        "cancelled",
        "waived",
      ],
      permit_stage: [
        "jurisdiction_not_assigned",
        "contractor_registration_required",
        "contractor_registration_in_progress",
        "jurisdiction_registration_complete",
        "engineering_not_ordered",
        "engineering_pending",
        "engineering_corrections_required",
        "engineering_complete",
        "application_being_prepared",
        "ready_for_submission",
        "application_submitted",
        "submission_received",
        "submission_accepted",
        "under_plan_review",
        "corrections_requested",
        "corrections_being_prepared",
        "corrections_resubmitted",
        "application_or_review_fees_due",
        "approved",
        "issuance_fees_due",
        "ready_to_issue",
        "permit_issued",
        "construction_and_inspection_phase",
        "final_inspection_pending",
        "ready_for_close_out",
        "closed_out",
        "on_hold",
        "denied",
        "cancelled",
        "expired",
        "renewal_required",
        "completed_by_another_contractor",
      ],
      permit_status_bucket: [
        "red",
        "orange",
        "yellow",
        "blue",
        "green",
        "gray",
      ],
      permit_type: [
        "pool",
        "screen_enclosure",
        "electrical",
        "plumbing",
        "gas",
        "deck",
        "retaining_wall",
        "demolition",
        "other",
      ],
      permit_update_source: [
        "manual",
        "jurisdiction_api",
        "webhook",
        "email_parse",
        "browser_automation",
      ],
      project_status: [
        "draft",
        "waiting_for_designer",
        "in_progress",
        "design_complete",
        "proposal_sent",
        "accepted",
        "rejected",
        "closed",
        "archived",
        "info_requested",
      ],
      proposal_status: ["draft", "sent", "accepted", "rejected"],
    },
  },
} as const
