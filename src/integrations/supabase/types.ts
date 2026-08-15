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
      contacts: {
        Row: {
          address: string | null
          contact_user_id: string | null
          created_at: string
          display_name: string
          email: string | null
          id: string
          lat: number | null
          lng: number | null
          owner_id: string
          phone: string | null
          photo_url: string | null
          relation: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          contact_user_id?: string | null
          created_at?: string
          display_name: string
          email?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          owner_id: string
          phone?: string | null
          photo_url?: string | null
          relation?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_user_id?: string | null
          created_at?: string
          display_name?: string
          email?: string | null
          id?: string
          lat?: number | null
          lng?: number | null
          owner_id?: string
          phone?: string | null
          photo_url?: string | null
          relation?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      conversations: {
        Row: {
          contact_user_id: string
          created_at: string
          id: string
          owner_id: string
        }
        Insert: {
          contact_user_id: string
          created_at?: string
          id?: string
          owner_id: string
        }
        Update: {
          contact_user_id?: string
          created_at?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      events: {
        Row: {
          attending: boolean
          created_at: string
          id: string
          note: string | null
          place: string | null
          starts_at: string | null
          starts_on: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          attending?: boolean
          created_at?: string
          id?: string
          note?: string | null
          place?: string | null
          starts_at?: string | null
          starts_on: string
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          attending?: boolean
          created_at?: string
          id?: string
          note?: string | null
          place?: string | null
          starts_at?: string | null
          starts_on?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          accepted_at: string | null
          contact_id: string
          created_at: string
          id: string
          owner_id: string
          token: string
        }
        Insert: {
          accepted_at?: string | null
          contact_id: string
          created_at?: string
          id?: string
          owner_id: string
          token: string
        }
        Update: {
          accepted_at?: string | null
          contact_id?: string
          created_at?: string
          id?: string
          owner_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "invites_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          sender_id: string
        }
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          sender_id: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          high_contrast: boolean
          home_address: string | null
          home_lat: number | null
          home_lng: number | null
          id: string
          last_lat: number | null
          last_lng: number | null
          last_seen_at: string | null
          photo_url: string | null
          share_live_location: boolean
          updated_at: string
          voice_enabled: boolean
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          high_contrast?: boolean
          home_address?: string | null
          home_lat?: number | null
          home_lng?: number | null
          id: string
          last_lat?: number | null
          last_lng?: number | null
          last_seen_at?: string | null
          photo_url?: string | null
          share_live_location?: boolean
          updated_at?: string
          voice_enabled?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string | null
          high_contrast?: boolean
          home_address?: string | null
          home_lat?: number | null
          home_lng?: number | null
          id?: string
          last_lat?: number | null
          last_lng?: number | null
          last_seen_at?: string | null
          photo_url?: string | null
          share_live_location?: boolean
          updated_at?: string
          voice_enabled?: boolean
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
    Enums: {},
  },
} as const
