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
      app_settings: {
        Row: {
          key: string
          value: Json
        }
        Insert: {
          key: string
          value: Json
        }
        Update: {
          key?: string
          value?: Json
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json | null
          id: string
          target: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json | null
          id?: string
          target?: string | null
        }
        Relationships: []
      }
      merchant_subscriptions: {
        Row: {
          cree_le: string
          debut: string
          fin: string
          id: string
          merchant_id: string
          mis_a_jour_le: string
          payment_id: string | null
          period: string
          plan_id: string
          shop_id: string
          statut: string
        }
        Insert: {
          cree_le?: string
          debut?: string
          fin: string
          id?: string
          merchant_id: string
          mis_a_jour_le?: string
          payment_id?: string | null
          period?: string
          plan_id: string
          shop_id: string
          statut: string
        }
        Update: {
          cree_le?: string
          debut?: string
          fin?: string
          id?: string
          merchant_id?: string
          mis_a_jour_le?: string
          payment_id?: string | null
          period?: string
          plan_id?: string
          shop_id?: string
          statut?: string
        }
        Relationships: [
          {
            foreignKeyName: "merchant_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "merchant_subscriptions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          currency: string
          customer_name: string
          id: string
          items: Json
          notes: string | null
          shop_id: string
          status: Database["public"]["Enums"]["order_status"]
          total: number
        }
        Insert: {
          created_at?: string
          currency: string
          customer_name: string
          id?: string
          items: Json
          notes?: string | null
          shop_id: string
          status?: Database["public"]["Enums"]["order_status"]
          total: number
        }
        Update: {
          created_at?: string
          currency?: string
          customer_name?: string
          id?: string
          items?: Json
          notes?: string | null
          shop_id?: string
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_events: {
        Row: {
          corps: Json
          created_at: string
          id: string
          recu_le: string
          resultat: string | null
          session_id: string | null
          signature_valide: boolean
          traite_le: string | null
          transaction_id: string | null
          type_evenement: string
        }
        Insert: {
          corps: Json
          created_at?: string
          id?: string
          recu_le?: string
          resultat?: string | null
          session_id?: string | null
          signature_valide?: boolean
          traite_le?: string | null
          transaction_id?: string | null
          type_evenement: string
        }
        Update: {
          corps?: Json
          created_at?: string
          id?: string
          recu_le?: string
          resultat?: string | null
          session_id?: string | null
          signature_valide?: boolean
          traite_le?: string | null
          transaction_id?: string | null
          type_evenement?: string
        }
        Relationships: []
      }
      plans: {
        Row: {
          active: boolean
          advanced_stats: boolean
          advanced_themes: boolean
          id: string
          max_active_promotions: number | null
          max_photos: number
          max_products: number | null
          name: string
          position: number
          price_usd: number
          promo_templates: string[]
        }
        Insert: {
          active?: boolean
          advanced_stats?: boolean
          advanced_themes?: boolean
          id: string
          max_active_promotions?: number | null
          max_photos?: number
          max_products?: number | null
          name: string
          position?: number
          price_usd?: number
          promo_templates?: string[]
        }
        Update: {
          active?: boolean
          advanced_stats?: boolean
          advanced_themes?: boolean
          id?: string
          max_active_promotions?: number | null
          max_photos?: number
          max_products?: number | null
          name?: string
          position?: number
          price_usd?: number
          promo_templates?: string[]
        }
        Relationships: []
      }
      plan_prices: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          period: string
          plan_id: string
          price_cdf: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          period: string
          plan_id: string
          price_cdf: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          period?: string
          plan_id?: string
          price_cdf?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_prices_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      product_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          position: number
          shop_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          position?: number
          shop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          position?: number
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_categories_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string
          currency: string
          description: string | null
          featured: boolean
          id: string
          images: string[]
          name: string
          price: number
          shop_id: string
          status: Database["public"]["Enums"]["product_status"]
          stock: number | null
          updated_at: string
          variants: Json
        }
        Insert: {
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          featured?: boolean
          id?: string
          images?: string[]
          name: string
          price: number
          shop_id: string
          status?: Database["public"]["Enums"]["product_status"]
          stock?: number | null
          updated_at?: string
          variants?: Json
        }
        Update: {
          category_id?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          featured?: boolean
          id?: string
          images?: string[]
          name?: string
          price?: number
          shop_id?: string
          status?: Database["public"]["Enums"]["product_status"]
          stock?: number | null
          updated_at?: string
          variants?: Json
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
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
          status: string
          vn_attributed_at: string | null
          vn_ref: string | null
          vn_signup_sent_at: string | null
          vn_vid: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          status?: string
          vn_attributed_at?: string | null
          vn_ref?: string | null
          vn_signup_sent_at?: string | null
          vn_vid?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          status?: string
          vn_attributed_at?: string | null
          vn_ref?: string | null
          vn_signup_sent_at?: string | null
          vn_vid?: string | null
        }
        Relationships: []
      }
      promotion_events: {
        Row: {
          created_at: string
          id: string
          kind: string
          promotion_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          kind: string
          promotion_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          promotion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_events_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotion_products: {
        Row: {
          discount_type: string | null
          discount_value: number | null
          position: number
          product_id: string
          promotion_id: string
        }
        Insert: {
          discount_type?: string | null
          discount_value?: number | null
          position?: number
          product_id: string
          promotion_id: string
        }
        Update: {
          discount_type?: string | null
          discount_value?: number | null
          position?: number
          product_id?: string
          promotion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotion_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "promotion_products_promotion_id_fkey"
            columns: ["promotion_id"]
            isOneToOne: false
            referencedRelation: "promotions"
            referencedColumns: ["id"]
          },
        ]
      }
      promotions: {
        Row: {
          badge_label: string | null
          button_label: string
          created_at: string
          description: string | null
          discount_type: string | null
          discount_value: number | null
          ends_at: string | null
          id: string
          image_url: string | null
          is_hidden: boolean
          position: number
          shop_id: string
          starts_at: string | null
          status: string
          template: string
          title: string
          updated_at: string
        }
        Insert: {
          badge_label?: string | null
          button_label?: string
          created_at?: string
          description?: string | null
          discount_type?: string | null
          discount_value?: number | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          position?: number
          shop_id: string
          starts_at?: string | null
          status?: string
          template?: string
          title: string
          updated_at?: string
        }
        Update: {
          badge_label?: string | null
          button_label?: string
          created_at?: string
          description?: string | null
          discount_type?: string | null
          discount_value?: number | null
          ends_at?: string | null
          id?: string
          image_url?: string | null
          is_hidden?: boolean
          position?: number
          shop_id?: string
          starts_at?: string | null
          status?: string
          template?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shop_reports: {
        Row: {
          created_at: string
          id: string
          reason: string
          resolved: boolean
          shop_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          reason: string
          resolved?: boolean
          shop_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string
          resolved?: boolean
          shop_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shop_reports_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
      shops: {
        Row: {
          address: string | null
          banner_url: string | null
          category: string | null
          category_custom: string | null
          city: string | null
          created_at: string
          currency: string
          description: string | null
          facebook: string | null
          hours: string | null
          id: string
          instagram: string | null
          is_published: boolean
          is_suspended: boolean
          logo_url: string | null
          name: string
          owner_id: string
          plan_expires_at: string | null
          plan_id: string
          primary_color: string
          reported_count: number
          slug: string
          slug_changed: boolean
          theme: string
          tiktok: string | null
          updated_at: string
          views: number
          whatsapp: string
        }
        Insert: {
          address?: string | null
          banner_url?: string | null
          category?: string | null
          category_custom?: string | null
          city?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          facebook?: string | null
          hours?: string | null
          id?: string
          instagram?: string | null
          is_published?: boolean
          is_suspended?: boolean
          logo_url?: string | null
          name: string
          owner_id: string
          plan_expires_at?: string | null
          plan_id?: string
          primary_color?: string
          reported_count?: number
          slug: string
          slug_changed?: boolean
          theme?: string
          tiktok?: string | null
          updated_at?: string
          views?: number
          whatsapp: string
        }
        Update: {
          address?: string | null
          banner_url?: string | null
          category?: string | null
          category_custom?: string | null
          city?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          facebook?: string | null
          hours?: string | null
          id?: string
          instagram?: string | null
          is_published?: boolean
          is_suspended?: boolean
          logo_url?: string | null
          name?: string
          owner_id?: string
          plan_expires_at?: string | null
          plan_id?: string
          primary_color?: string
          reported_count?: number
          slug?: string
          slug_changed?: boolean
          theme?: string
          tiktok?: string | null
          updated_at?: string
          views?: number
          whatsapp?: string
        }
        Relationships: [
          {
            foreignKeyName: "shops_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          admin_note: string | null
          amount: number | null
          checkout_url: string | null
          created_at: string
          cree_le: string
          frais: number | null
          id: string
          merchant_id: string | null
          method: string | null
          methode: string | null
          months: number | null
          montant_cdf: number | null
          montant_debite: number | null
          montant_net: number | null
          paye_le: string | null
          period: string | null
          plan_id: string
          reference: string | null
          reviewed_at: string | null
          saspay_session_id: string | null
          saspay_transaction_id: string | null
          shop_id: string | null
          status: string | null
          statut: string | null
        }
        Insert: {
          admin_note?: string | null
          amount?: number | null
          checkout_url?: string | null
          created_at?: string
          cree_le?: string
          frais?: number | null
          id?: string
          merchant_id?: string | null
          method?: string | null
          methode?: string | null
          months?: number | null
          montant_cdf?: number | null
          montant_debite?: number | null
          montant_net?: number | null
          paye_le?: string | null
          period?: string | null
          plan_id: string
          reference?: string | null
          reviewed_at?: string | null
          saspay_session_id?: string | null
          saspay_transaction_id?: string | null
          shop_id?: string | null
          status?: string | null
          statut?: string | null
        }
        Update: {
          admin_note?: string | null
          amount?: number | null
          checkout_url?: string | null
          created_at?: string
          cree_le?: string
          frais?: number | null
          id?: string
          merchant_id?: string | null
          method?: string | null
          methode?: string | null
          months?: number | null
          montant_cdf?: number | null
          montant_debite?: number | null
          montant_net?: number | null
          paye_le?: string | null
          period?: string | null
          plan_id?: string
          reference?: string | null
          reviewed_at?: string | null
          saspay_session_id?: string | null
          saspay_transaction_id?: string | null
          shop_id?: string | null
          status?: string | null
          statut?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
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
      support_broadcasts: {
        Row: {
          admin_id: string
          cible: string
          cree_le: string
          destinataires_count: number
          echoues_count: number
          envoyes_count: number
          id: string
          lus_count: number
          message: string
          statut: string
          titre: string
        }
        Insert: {
          admin_id: string
          cible: string
          cree_le?: string
          destinataires_count?: number
          echoues_count?: number
          envoyes_count?: number
          id?: string
          lus_count?: number
          message: string
          statut?: string
          titre: string
        }
        Update: {
          admin_id?: string
          cible?: string
          cree_le?: string
          destinataires_count?: number
          echoues_count?: number
          envoyes_count?: number
          id?: string
          lus_count?: number
          message?: string
          statut?: string
          titre?: string
        }
        Relationships: []
      }
      support_broadcast_recipients: {
        Row: {
          broadcast_id: string
          cree_le: string
          email: string
          email_erreur: string | null
          email_statut: string
          id: string
          lu_le: string | null
          merchant_id: string
          shop_id: string | null
        }
        Insert: {
          broadcast_id: string
          cree_le?: string
          email: string
          email_erreur?: string | null
          email_statut?: string
          id?: string
          lu_le?: string | null
          merchant_id: string
          shop_id?: string | null
        }
        Update: {
          broadcast_id?: string
          cree_le?: string
          email?: string
          email_erreur?: string | null
          email_statut?: string
          id?: string
          lu_le?: string | null
          merchant_id?: string
          shop_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "support_broadcast_recipients_broadcast_id_fkey"
            columns: ["broadcast_id"]
            isOneToOne: false
            referencedRelation: "support_broadcasts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "support_broadcast_recipients_shop_id_fkey"
            columns: ["shop_id"]
            isOneToOne: false
            referencedRelation: "shops"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      increment_shop_view: { Args: { _slug: string }; Returns: undefined }
      is_active_user: { Args: { _uid: string }; Returns: boolean }
      is_promotion_owner: { Args: { _promo_id: string }; Returns: boolean }
      is_promotion_public: { Args: { _promo_id: string }; Returns: boolean }
      is_shop_owner: { Args: { _shop_id: string }; Returns: boolean }
      is_shop_public: { Args: { _shop_id: string }; Returns: boolean }
      slug_available: { Args: { _slug: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "merchant"
      order_status: "new" | "confirmed" | "delivered" | "cancelled"
      payment_status: "pending" | "approved" | "rejected"
      product_status: "active" | "hidden" | "out_of_stock"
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
      app_role: ["admin", "merchant"],
      order_status: ["new", "confirmed", "delivered", "cancelled"],
      payment_status: ["pending", "approved", "rejected"],
      product_status: ["active", "hidden", "out_of_stock"],
    },
  },
} as const
