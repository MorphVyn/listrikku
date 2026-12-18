
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "meter_readings": {
                  Row: {
                    "id": string,"kwh_remaining": number,"meter_id": string,"read_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "id"?: string,"kwh_remaining": number,"meter_id": string,"read_at"?: string
                  }
                  Update: {
                    "id"?: string,"kwh_remaining"?: number,"meter_id"?: string,"read_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meter_readings_meter_id_fkey"
      columns: ["meter_id"]
isOneToOne: false
      referencedRelation: "meters"
      referencedColumns: ["id"]
    }
                  ]
                },"meters": {
                  Row: {
                    "created_at": string,"customer_name": string,"id": string,"idpel": string,"label": string,"monthly_budget": number | null,"owner_id": string,"power_va": number,"property_id": string | null,"tariff": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"customer_name": string,"id"?: string,"idpel": string,"label": string,"monthly_budget"?: number | null,"owner_id": string,"power_va": number,"property_id"?: string | null,"tariff": string
                  }
                  Update: {
                    "created_at"?: string,"customer_name"?: string,"id"?: string,"idpel"?: string,"label"?: string,"monthly_budget"?: number | null,"owner_id"?: string,"power_va"?: number,"property_id"?: string | null,"tariff"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "meters_property_id_owner_id_fkey"
      columns: ["property_id","owner_id"]
isOneToOne: false
      referencedRelation: "properties"
      referencedColumns: ["id","owner_id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "id": string,"name": string,"wa_number": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "id": string,"name"?: string,"wa_number"?: string | null
                  }
                  Update: {
                    "id"?: string,"name"?: string,"wa_number"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"properties": {
                  Row: {
                    "created_at": string,"id": string,"name": string,"owner_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"name": string,"owner_id"?: string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"name"?: string,"owner_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"topup_rules": {
                  Row: {
                    "active": boolean,"amount": number,"interval_days": number,"meter_id": string,"mode": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"amount": number,"interval_days": number,"meter_id": string,"mode"?: string
                  }
                  Update: {
                    "active"?: boolean,"amount"?: number,"interval_days"?: number,"meter_id"?: string,"mode"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "topup_rules_meter_id_fkey"
      columns: ["meter_id"]
isOneToOne: true
      referencedRelation: "meters"
      referencedColumns: ["id"]
    }
                  ]
                },"transactions": {
                  Row: {
                    "amount": number,"completed_at": string | null,"created_at": string,"fail_reason": string | null,"fee": number,"filled_at": string | null,"id": string,"idempotency_key": string,"kwh": number | null,"meter_id": string,"paid_at": string | null,"payment_expires_at": string | null,"payment_id": string | null,"payment_ref": string | null,"payment_url": string | null,"processed_at": string | null,"provider_ref": string | null,"refund_ref": string | null,"refund_status": string | null,"simulated": boolean,"status": Database["public"]['Enums']["transaction_status"],"token_code": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"completed_at"?: string | null,"created_at"?: string,"fail_reason"?: string | null,"fee": number,"filled_at"?: string | null,"id"?: string,"idempotency_key": string,"kwh"?: number | null,"meter_id": string,"paid_at"?: string | null,"payment_expires_at"?: string | null,"payment_id"?: string | null,"payment_ref"?: string | null,"payment_url"?: string | null,"processed_at"?: string | null,"provider_ref"?: string | null,"refund_ref"?: string | null,"refund_status"?: string | null,"simulated"?: boolean,"status"?: Database["public"]['Enums']["transaction_status"],"token_code"?: string | null
                  }
                  Update: {
                    "amount"?: number,"completed_at"?: string | null,"created_at"?: string,"fail_reason"?: string | null,"fee"?: number,"filled_at"?: string | null,"id"?: string,"idempotency_key"?: string,"kwh"?: number | null,"meter_id"?: string,"paid_at"?: string | null,"payment_expires_at"?: string | null,"payment_id"?: string | null,"payment_ref"?: string | null,"payment_url"?: string | null,"processed_at"?: string | null,"provider_ref"?: string | null,"refund_ref"?: string | null,"refund_status"?: string | null,"simulated"?: boolean,"status"?: Database["public"]['Enums']["transaction_status"],"token_code"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "transactions_meter_id_fkey"
      columns: ["meter_id"]
isOneToOne: false
      referencedRelation: "meters"
      referencedColumns: ["id"]
    }
                  ]
                },"webhook_events": {
                  Row: {
                    "event_id": string,"id": number,"payload": NonNullable<Json>,"provider": string,"received_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "event_id": string,"id"?: never,"payload": NonNullable<Json>,"provider": string,"received_at"?: string
                  }
                  Update: {
                    "event_id"?: string,"id"?: never,"payload"?: NonNullable<Json>,"provider"?: string,"received_at"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            [_ in never]: never
          }
          Enums: {
            "transaction_status": "menunggu_bayar"|"dibayar"|"diproses"|"sukses"|"gagal"|"refund"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "transaction_status": ["menunggu_bayar", "dibayar", "diproses", "sukses", "gagal", "refund"]
          }
        }
} as const
