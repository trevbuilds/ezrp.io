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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      credit_balances: {
        Row: {
          balance: number
          plan: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          plan?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          plan?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      credit_ledger: {
        Row: {
          balance_after: number | null
          charged: number
          cost: number
          created_at: string
          id: number
          kind: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance_after?: number | null
          charged: number
          cost: number
          created_at?: string
          id?: never
          kind: string
          user_id: string
        }
        Update: {
          balance_after?: number | null
          charged?: number
          cost?: number
          created_at?: string
          id?: never
          kind?: string
          user_id?: string
        }
        Relationships: []
      }
      library_harvest_items: {
        Row: {
          citation_title: string
          citation_url: string
          classified_at: string | null
          classifier_note: string
          created_at: string
          id: string
          model_passes: number
          pack: string
          page_id: string
          proposed_body: string
          proposed_intro: string
          proposed_slug: string | null
          proposed_topic: string
          reject_reason: string | null
          reviewed_at: string | null
          seed_id: string | null
          source: string
          status: string
          updated_at: string
          wiki_def_null: boolean
        }
        ComputedFields: never
        Insert: {
          citation_title?: string
          citation_url: string
          classified_at?: string | null
          classifier_note?: string
          created_at?: string
          id?: string
          model_passes?: number
          pack: string
          page_id: string
          proposed_body?: string
          proposed_intro?: string
          proposed_slug?: string | null
          proposed_topic?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          seed_id?: string | null
          source?: string
          status?: string
          updated_at?: string
          wiki_def_null?: boolean
        }
        Update: {
          citation_title?: string
          citation_url?: string
          classified_at?: string | null
          classifier_note?: string
          created_at?: string
          id?: string
          model_passes?: number
          pack?: string
          page_id?: string
          proposed_body?: string
          proposed_intro?: string
          proposed_slug?: string | null
          proposed_topic?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          seed_id?: string | null
          source?: string
          status?: string
          updated_at?: string
          wiki_def_null?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "library_harvest_items_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: true
            referencedRelation: "library_harvest_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_harvest_items_seed_id_fkey"
            columns: ["seed_id"]
            isOneToOne: false
            referencedRelation: "library_harvest_seeds"
            referencedColumns: ["id"]
          },
        ]
      }
      library_harvest_pages: {
        Row: {
          content_hash: string
          error: string | null
          fetched_at: string
          http_status: number | null
          id: string
          raw_text: string
          status: string
          title: string
          url: string
          url_hash: string
        }
        ComputedFields: never
        Insert: {
          content_hash?: string
          error?: string | null
          fetched_at?: string
          http_status?: number | null
          id?: string
          raw_text?: string
          status: string
          title?: string
          url: string
          url_hash: string
        }
        Update: {
          content_hash?: string
          error?: string | null
          fetched_at?: string
          http_status?: number | null
          id?: string
          raw_text?: string
          status?: string
          title?: string
          url?: string
          url_hash?: string
        }
        Relationships: []
      }
      library_harvest_seeds: {
        Row: {
          created_at: string
          enabled: boolean
          facet: string | null
          id: string
          kind: string
          label: string
          pack: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          facet?: string | null
          id?: string
          kind: string
          label: string
          pack: string
          value: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          facet?: string | null
          id?: string
          kind?: string
          label?: string
          pack?: string
          value?: string
        }
        Relationships: []
      }
      library_harvest_versions: {
        Row: {
          changed: boolean
          content_hash: string
          error: string | null
          fetched_at: string
          http_status: number | null
          id: string
          page_id: string
          raw_text: string
          seed_id: string
          status: string
          title: string
          url: string
          version: number
        }
        ComputedFields: never
        Insert: {
          changed?: boolean
          content_hash?: string
          error?: string | null
          fetched_at?: string
          http_status?: number | null
          id?: string
          page_id: string
          raw_text?: string
          seed_id: string
          status: string
          title?: string
          url: string
          version: number
        }
        Update: {
          changed?: boolean
          content_hash?: string
          error?: string | null
          fetched_at?: string
          http_status?: number | null
          id?: string
          page_id?: string
          raw_text?: string
          seed_id?: string
          status?: string
          title?: string
          url?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "library_harvest_versions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "library_harvest_pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "library_harvest_versions_seed_id_fkey"
            columns: ["seed_id"]
            isOneToOne: false
            referencedRelation: "library_harvest_seeds"
            referencedColumns: ["id"]
          },
        ]
      }
      library_lessons: {
        Row: {
          au_only: boolean
          body: string
          checks: NonNullable<Json>
          created_at: string
          id: string
          kind: string
          nearest: string
          reject_reason: string | null
          reviewed_at: string | null
          sightings: number
          sources: NonNullable<Json>
          status: string
          stream: string
          target_slug: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          au_only?: boolean
          body: string
          checks?: NonNullable<Json>
          created_at?: string
          id?: string
          kind: string
          nearest?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          sightings?: number
          sources?: NonNullable<Json>
          status?: string
          stream?: string
          target_slug?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          au_only?: boolean
          body?: string
          checks?: NonNullable<Json>
          created_at?: string
          id?: string
          kind?: string
          nearest?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          sightings?: number
          sources?: NonNullable<Json>
          status?: string
          stream?: string
          target_slug?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      notifications: {
        Row: {
          audience: string
          body: string
          created_at: string
          href: string | null
          id: string
          kind: string
          meta: NonNullable<Json>
          read_at: string | null
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          audience: string
          body?: string
          created_at?: string
          href?: string | null
          id?: string
          kind: string
          meta?: NonNullable<Json>
          read_at?: string | null
          title: string
          user_id?: string | null
        }
        Update: {
          audience?: string
          body?: string
          created_at?: string
          href?: string | null
          id?: string
          kind?: string
          meta?: NonNullable<Json>
          read_at?: string | null
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      saved_projects: {
        Row: {
          created_at: string
          data: NonNullable<Json>
          id: string
          name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          data: NonNullable<Json>
          id?: string
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          data?: NonNullable<Json>
          id?: string
          name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      saved_scopes: {
        Row: {
          created_at: string
          id: string
          name: string | null
          picks: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name?: string | null
          picks: string[]
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string | null
          picks?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      stripe_payments: {
        Row: {
          amount: number
          created_at: string
          credits: number
          currency: string
          pack: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          credits: number
          currency: string
          pack: string
          session_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          credits?: number
          currency?: string
          pack?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      usage_daily: {
        Row: {
          day: string
          subject: string
          used: number
        }
        ComputedFields: never
        Insert: {
          day?: string
          subject: string
          used?: number
        }
        Update: {
          day?: string
          subject?: string
          used?: number
        }
        Relationships: []
      }
      usage_events: {
        Row: {
          at: string
          cost: number
          id: number
          kind: string
          meta: Json | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          cost: number
          id?: never
          kind: string
          meta?: Json | null
          subject: string
        }
        Update: {
          at?: string
          cost?: number
          id?: never
          kind?: string
          meta?: Json | null
          subject?: string
        }
        Relationships: []
      }
      usage_requests: {
        Row: {
          created_at: string
          credits: number | null
          decided_at: string | null
          email: string | null
          id: string
          reason: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credits?: number | null
          decided_at?: string | null
          email?: string | null
          id?: string
          reason: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          credits?: number | null
          decided_at?: string | null
          email?: string | null
          id?: string
          reason?: string
          status?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      grant_credits: {
        Args: { p_credits: number; p_user: string }
        Returns: number
      }
      spend_generation: {
        Args: {
          p_cost: number
          p_daily_limit: number
          p_enforce_balance: boolean
          p_kind: string
          p_subject: string
          p_user: string
        }
        Returns: Json
      }
      spend_generation_v2: {
        Args: {
          p_cost: number
          p_enforce_balance: boolean
          p_hour_limit: number
          p_kind: string
          p_kind_week_limit: number
          p_paid_hour_limit: number
          p_subject: string
          p_user: string
          p_week_limit: number
        }
        Returns: Json
      }
      use_bonus_credits: {
        Args: { p_cost: number; p_kind: string; p_user: string }
        Returns: number
      }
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
