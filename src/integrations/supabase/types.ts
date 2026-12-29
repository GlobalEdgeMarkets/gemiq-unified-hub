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
      assessment_credits: {
        Row: {
          amount_total: number | null
          consumed_assessment_key: string | null
          consumed_at: string | null
          consumed_submission_id: string | null
          created_at: string
          currency: string | null
          email: string
          id: string
          lookup_key: string | null
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_total?: number | null
          consumed_assessment_key?: string | null
          consumed_at?: string | null
          consumed_submission_id?: string | null
          created_at?: string
          currency?: string | null
          email: string
          id?: string
          lookup_key?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Update: {
          amount_total?: number | null
          consumed_assessment_key?: string | null
          consumed_at?: string | null
          consumed_submission_id?: string | null
          created_at?: string
          currency?: string | null
          email?: string
          id?: string
          lookup_key?: string | null
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      email_unsubscribes: {
        Row: {
          created_at: string
          email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
        }
        Update: {
          created_at?: string
          email?: string
        }
        Relationships: []
      }
      hub_composite_settings: {
        Row: {
          id: boolean
          methodology: NonNullable<Json>
          settings: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          methodology?: NonNullable<Json>
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          methodology?: NonNullable<Json>
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      hub_e2e_runs: {
        Row: {
          assessment_key: string
          checks: NonNullable<Json>
          cleaned_at: string | null
          email: string
          finished_at: string | null
          id: string
          source: string
          started_at: string
          status: string
          submission_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_key: string
          checks?: NonNullable<Json>
          cleaned_at?: string | null
          email: string
          finished_at?: string | null
          id?: string
          source?: string
          started_at?: string
          status?: string
          submission_id?: string | null
          user_id?: string | null
        }
        Update: {
          assessment_key?: string
          checks?: NonNullable<Json>
          cleaned_at?: string | null
          email?: string
          finished_at?: string | null
          id?: string
          source?: string
          started_at?: string
          status?: string
          submission_id?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      hub_e2e_settings: {
        Row: {
          assessments: string[]
          base_email: string
          enabled: boolean
          id: string
          keep_days: number
          last_cleanup_at: string | null
          updated_at: string
          updated_by: string | null
          workflows: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          assessments?: string[]
          base_email?: string
          enabled?: boolean
          id?: string
          keep_days?: number
          last_cleanup_at?: string | null
          updated_at?: string
          updated_by?: string | null
          workflows?: NonNullable<Json>
        }
        Update: {
          assessments?: string[]
          base_email?: string
          enabled?: boolean
          id?: string
          keep_days?: number
          last_cleanup_at?: string | null
          updated_at?: string
          updated_by?: string | null
          workflows?: NonNullable<Json>
        }
        Relationships: []
      }
      hub_followup_queue: {
        Row: {
          assessment_key: string
          created_at: string
          email: string
          error: string | null
          id: string
          send_at: string
          sent_at: string | null
          status: string
          step: string
          submission_id: string
        }
        ComputedFields: never
        Insert: {
          assessment_key: string
          created_at?: string
          email: string
          error?: string | null
          id?: string
          send_at: string
          sent_at?: string | null
          status?: string
          step: string
          submission_id: string
        }
        Update: {
          assessment_key?: string
          created_at?: string
          email?: string
          error?: string | null
          id?: string
          send_at?: string
          sent_at?: string | null
          status?: string
          step?: string
          submission_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hub_followup_queue_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_followup_rules: {
        Row: {
          rules: NonNullable<Json>
          scope: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          rules?: NonNullable<Json>
          scope: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          rules?: NonNullable<Json>
          scope?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      hub_free_access: {
        Row: {
          assessment_key: string | null
          created_at: string
          email: string
          email_key: string
          email_verified_at: string | null
          submission_id: string | null
          updated_at: string
          used_at: string | null
          user_id: string
          verify_sent_at: string | null
          verify_token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          assessment_key?: string | null
          created_at?: string
          email: string
          email_key: string
          email_verified_at?: string | null
          submission_id?: string | null
          updated_at?: string
          used_at?: string | null
          user_id: string
          verify_sent_at?: string | null
          verify_token_hash?: string | null
        }
        Update: {
          assessment_key?: string | null
          created_at?: string
          email?: string
          email_key?: string
          email_verified_at?: string | null
          submission_id?: string | null
          updated_at?: string
          used_at?: string | null
          user_id?: string
          verify_sent_at?: string | null
          verify_token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "hub_free_access_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      hub_global_settings: {
        Row: {
          access_modes_enabled: boolean
          checkout_cta: string | null
          guarantee_line: string | null
          id: boolean
          notice: string | null
          notice_level: string
          trial_line: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          access_modes_enabled?: boolean
          checkout_cta?: string | null
          guarantee_line?: string | null
          id?: boolean
          notice?: string | null
          notice_level?: string
          trial_line?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          access_modes_enabled?: boolean
          checkout_cta?: string | null
          guarantee_line?: string | null
          id?: boolean
          notice?: string | null
          notice_level?: string
          trial_line?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      hub_iq_apps: {
        Row: {
          access_mode: string
          created_at: string
          description: string | null
          key: string
          last_checked_at: string | null
          last_status: Json | null
          lifecycle: string
          name: string
          notice: string | null
          notice_level: string
          onboarding_checks: NonNullable<Json>
          paused: boolean
          purge_url: string | null
          site_url: string
          status_url: string | null
          track: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          access_mode?: string
          created_at?: string
          description?: string | null
          key: string
          last_checked_at?: string | null
          last_status?: Json | null
          lifecycle?: string
          name: string
          notice?: string | null
          notice_level?: string
          onboarding_checks?: NonNullable<Json>
          paused?: boolean
          purge_url?: string | null
          site_url: string
          status_url?: string | null
          track?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          access_mode?: string
          created_at?: string
          description?: string | null
          key?: string
          last_checked_at?: string | null
          last_status?: Json | null
          lifecycle?: string
          name?: string
          notice?: string | null
          notice_level?: string
          onboarding_checks?: NonNullable<Json>
          paused?: boolean
          purge_url?: string | null
          site_url?: string
          status_url?: string | null
          track?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      hub_iq_content: {
        Row: {
          assessment_key: string
          body: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          published_at: string | null
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          assessment_key: string
          body: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          status?: string
          version: number
        }
        Update: {
          assessment_key?: string
          body?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          status?: string
          version?: number
        }
        Relationships: []
      }
      hub_messaging_settings: {
        Row: {
          id: boolean
          last_hook_results: Json | null
          publish_hooks: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          last_hook_results?: Json | null
          publish_hooks?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: boolean
          last_hook_results?: Json | null
          publish_hooks?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      hub_messaging_versions: {
        Row: {
          body: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          note: string | null
          published_at: string | null
          status: string
          version: number
        }
        ComputedFields: never
        Insert: {
          body: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          status?: string
          version: number
        }
        Update: {
          body?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          note?: string | null
          published_at?: string | null
          status?: string
          version?: number
        }
        Relationships: []
      }
      hub_report_settings: {
        Row: {
          scope: string
          settings: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          scope: string
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          scope?: string
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          company: string | null
          created_at: string
          email: string | null
          first_name: string | null
          full_name: string | null
          hubspot_contact_id: string | null
          id: string
          industry: string | null
          last_name: string | null
          role: string | null
          title: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          company?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          hubspot_contact_id?: string | null
          id: string
          industry?: string | null
          last_name?: string | null
          role?: string | null
          title?: string | null
          updated_at?: string
        }
        Update: {
          company?: string | null
          created_at?: string
          email?: string | null
          first_name?: string | null
          full_name?: string | null
          hubspot_contact_id?: string | null
          id?: string
          industry?: string | null
          last_name?: string | null
          role?: string | null
          title?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      retry_queue: {
        Row: {
          attempts: number
          created_at: string
          id: string
          job_type: string
          last_error: string | null
          max_attempts: number
          next_attempt_at: string
          payload: NonNullable<Json>
          status: string
          submission_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string
          id?: string
          job_type: string
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload: NonNullable<Json>
          status?: string
          submission_id?: string | null
          updated_at?: string
        }
        Update: {
          attempts?: number
          created_at?: string
          id?: string
          job_type?: string
          last_error?: string | null
          max_attempts?: number
          next_attempt_at?: string
          payload?: NonNullable<Json>
          status?: string
          submission_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "retry_queue_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "submissions"
            referencedColumns: ["id"]
          },
        ]
      }
      submissions: {
        Row: {
          admin_actions: NonNullable<Json>
          answers: Json | null
          assessment_key: string
          attempt_id: string | null
          content_version: number | null
          created_at: string
          dimensions: NonNullable<Json>
          email: string
          hubspot_contact_id: string | null
          hubspot_sync_error: string | null
          hubspot_synced_at: string | null
          id: string
          metadata: Json | null
          report_content: Json | null
          report_generated_at: string | null
          report_hidden: boolean
          report_unlocked_override: boolean | null
          score: number | null
          score_check: Json | null
          submitted_at: string
          tier: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          admin_actions?: NonNullable<Json>
          answers?: Json | null
          assessment_key: string
          attempt_id?: string | null
          content_version?: number | null
          created_at?: string
          dimensions?: NonNullable<Json>
          email: string
          hubspot_contact_id?: string | null
          hubspot_sync_error?: string | null
          hubspot_synced_at?: string | null
          id?: string
          metadata?: Json | null
          report_content?: Json | null
          report_generated_at?: string | null
          report_hidden?: boolean
          report_unlocked_override?: boolean | null
          score?: number | null
          score_check?: Json | null
          submitted_at?: string
          tier?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          admin_actions?: NonNullable<Json>
          answers?: Json | null
          assessment_key?: string
          attempt_id?: string | null
          content_version?: number | null
          created_at?: string
          dimensions?: NonNullable<Json>
          email?: string
          hubspot_contact_id?: string | null
          hubspot_sync_error?: string | null
          hubspot_synced_at?: string | null
          id?: string
          metadata?: Json | null
          report_content?: Json | null
          report_generated_at?: string | null
          report_hidden?: boolean
          report_unlocked_override?: boolean | null
          score?: number | null
          score_check?: Json | null
          submitted_at?: string
          tier?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string
          current_period_end: string | null
          id: string
          lookup_key: string | null
          selected_assessments: string[]
          status: string
          stripe_customer_id: string | null
          stripe_price_id: string | null
          stripe_subscription_id: string | null
          trial_assessment_limit: number
          trial_assessments_used: number
          trial_ends_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          lookup_key?: string | null
          selected_assessments?: string[]
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          trial_assessment_limit?: number
          trial_assessments_used?: number
          trial_ends_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          id?: string
          lookup_key?: string | null
          selected_assessments?: string[]
          status?: string
          stripe_customer_id?: string | null
          stripe_price_id?: string | null
          stripe_subscription_id?: string | null
          trial_assessment_limit?: number
          trial_assessments_used?: number
          trial_ends_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
