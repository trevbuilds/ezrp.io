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
        Relationships: []
      }
      library_lessons: {
        Row: {
          au_only: boolean
          body: string
          checks: Json
          created_at: string
          id: string
          kind: string
          nearest: string
          reject_reason: string | null
          reviewed_at: string | null
          sightings: number
          sources: Json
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
          checks?: Json
          created_at?: string
          id?: string
          kind: string
          nearest?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          sightings?: number
          sources?: Json
          status?: string
          stream?: string
          target_slug?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          au_only?: boolean
          body?: string
          checks?: Json
          created_at?: string
          id?: string
          kind?: string
          nearest?: string
          reject_reason?: string | null
          reviewed_at?: string | null
          sightings?: number
          sources?: Json
          status?: string
          stream?: string
          target_slug?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          key: string
          updated_at: string
          value: Json
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value?: Json
        }
        Update: {
          key?: string
          updated_at?: string
          value?: Json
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
          meta: Json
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
          meta?: Json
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
          meta?: Json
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
