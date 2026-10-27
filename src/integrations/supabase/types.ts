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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      audit_logs: {
        Row: {
          activity: Database["public"]["Enums"]["audit_activity"]
          actor_name: string
          batch_id: string
          created_at: string
          id: string
          is_simulated: boolean
          summary: string
        }
        Insert: {
          activity: Database["public"]["Enums"]["audit_activity"]
          actor_name: string
          batch_id: string
          created_at?: string
          id?: string
          is_simulated?: boolean
          summary: string
        }
        Update: {
          activity?: Database["public"]["Enums"]["audit_activity"]
          actor_name?: string
          batch_id?: string
          created_at?: string
          id?: string
          is_simulated?: boolean
          summary?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      batches: {
        Row: {
          batch_code: string
          created_at: string
          created_by: string | null
          document_name: string | null
          harvest_date: string
          id: string
          is_simulated: boolean
          origin: string
          photo_url: string | null
          producer: string
          product_name: string
          registration_date: string
          status: Database["public"]["Enums"]["batch_status"]
          updated_at: string
          variety: string
        }
        Insert: {
          batch_code: string
          created_at?: string
          created_by?: string | null
          document_name?: string | null
          harvest_date: string
          id?: string
          is_simulated?: boolean
          origin: string
          photo_url?: string | null
          producer: string
          product_name: string
          registration_date: string
          status?: Database["public"]["Enums"]["batch_status"]
          updated_at?: string
          variety: string
        }
        Update: {
          batch_code?: string
          created_at?: string
          created_by?: string | null
          document_name?: string | null
          harvest_date?: string
          id?: string
          is_simulated?: boolean
          origin?: string
          photo_url?: string | null
          producer?: string
          product_name?: string
          registration_date?: string
          status?: Database["public"]["Enums"]["batch_status"]
          updated_at?: string
          variety?: string
        }
        Relationships: []
      }
      chain_records: {
        Row: {
          batch_id: string
          block_number: number | null
          created_by: string | null
          data_hash: string
          id: string
          network: string
          recorded_at: string
          recorder: string
          status: string
          tx_hash: string | null
        }
        Insert: {
          batch_id: string
          block_number?: number | null
          created_by?: string | null
          data_hash: string
          id?: string
          network?: string
          recorded_at?: string
          recorder: string
          status?: string
          tx_hash?: string | null
        }
        Update: {
          batch_id?: string
          block_number?: number | null
          created_by?: string | null
          data_hash?: string
          id?: string
          network?: string
          recorded_at?: string
          recorder?: string
          status?: string
          tx_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chain_records_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
      local_knowledge: {
        Row: {
          description: string
          id: string
          indicator_key: string
          method: string
          name: string
          reference: string
          sort_order: number
          source: string
          updated_at: string
        }
        Insert: {
          description?: string
          id?: string
          indicator_key: string
          method?: string
          name: string
          reference?: string
          sort_order?: number
          source?: string
          updated_at?: string
        }
        Update: {
          description?: string
          id?: string
          indicator_key?: string
          method?: string
          name?: string
          reference?: string
          sort_order?: number
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
        }
        Insert: {
          created_at?: string
          display_name: string
          id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
        }
        Relationships: []
      }
      sources: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          is_simulated: boolean
          name: string
          source_date: string | null
          source_type: string
          summary: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_simulated?: boolean
          name: string
          source_date?: string | null
          source_type: string
          summary: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          is_simulated?: boolean
          name?: string
          source_date?: string | null
          source_type?: string
          summary?: string
        }
        Relationships: []
      }
      verification_results: {
        Row: {
          id: string
          knowledge_id: string
          observation: string
          result: Database["public"]["Enums"]["indicator_result"]
          verification_id: string
        }
        Insert: {
          id?: string
          knowledge_id: string
          observation?: string
          result?: Database["public"]["Enums"]["indicator_result"]
          verification_id: string
        }
        Update: {
          id?: string
          knowledge_id?: string
          observation?: string
          result?: Database["public"]["Enums"]["indicator_result"]
          verification_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "verification_results_knowledge_id_fkey"
            columns: ["knowledge_id"]
            isOneToOne: false
            referencedRelation: "local_knowledge"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "verification_results_verification_id_fkey"
            columns: ["verification_id"]
            isOneToOne: false
            referencedRelation: "verifications"
            referencedColumns: ["id"]
          },
        ]
      }
      verifications: {
        Row: {
          approved: boolean
          batch_id: string
          created_by: string | null
          evidence: string
          id: string
          inspected_at: string
          inspector: string
          is_simulated: boolean
          notes: string
          status: Database["public"]["Enums"]["batch_status"]
        }
        Insert: {
          approved?: boolean
          batch_id: string
          created_by?: string | null
          evidence?: string
          id?: string
          inspected_at?: string
          inspector: string
          is_simulated?: boolean
          notes?: string
          status: Database["public"]["Enums"]["batch_status"]
        }
        Update: {
          approved?: boolean
          batch_id?: string
          created_by?: string | null
          evidence?: string
          id?: string
          inspected_at?: string
          inspector?: string
          is_simulated?: boolean
          notes?: string
          status?: Database["public"]["Enums"]["batch_status"]
        }
        Relationships: [
          {
            foreignKeyName: "verifications_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "batches"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_actor: { Args: never; Returns: string }
      get_public_batch: { Args: { _code: string }; Returns: Json }
      save_verification: {
        Args: {
          _approve: boolean
          _batch_id: string
          _evidence: string
          _inspector: string
          _notes: string
          _results: Json
          _status: Database["public"]["Enums"]["batch_status"]
        }
        Returns: string
      }
    }
    Enums: {
      audit_activity:
        | "registrasi"
        | "pemeriksaan"
        | "pengesahan"
        | "blockchain"
        | "perubahan"
      batch_status: "menunggu" | "sesuai" | "lanjutan" | "tidak_sesuai"
      indicator_result: "belum" | "sesuai" | "meragukan" | "tidak"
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
    Enums: {
      audit_activity: [
        "registrasi",
        "pemeriksaan",
        "pengesahan",
        "blockchain",
        "perubahan",
      ],
      batch_status: ["menunggu", "sesuai", "lanjutan", "tidak_sesuai"],
      indicator_result: ["belum", "sesuai", "meragukan", "tidak"],
    },
  },
} as const
