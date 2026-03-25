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
    PostgrestVersion: "14.4"
  }
  public: {
    Tables: {
      categories: {
        Row: {
          icon_url: string | null
          id: number
          name: string
          parent_id: number | null
          slug: string
          sort_order: number | null
        }
        Insert: {
          icon_url?: string | null
          id?: number
          name: string
          parent_id?: number | null
          slug: string
          sort_order?: number | null
        }
        Update: {
          icon_url?: string | null
          id?: number
          name?: string
          parent_id?: number | null
          slug?: string
          sort_order?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      course_sections: {
        Row: {
          course_id: string
          id: string
          sort_order: number | null
          title: string
        }
        Insert: {
          course_id: string
          id?: string
          sort_order?: number | null
          title: string
        }
        Update: {
          course_id?: string
          id?: string
          sort_order?: number | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_sections_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          avg_rating: number | null
          category_id: number | null
          certificate_template_id: number | null
          certificate_threshold_pct: number | null
          created_at: string | null
          description: string | null
          difficulty_level: string | null
          discount_ends_at: string | null
          discount_price: number | null
          enrollment_count: number | null
          id: string
          instructor_id: string | null
          intro_video_url: string | null
          is_published: boolean | null
          language: string | null
          meta_description: string | null
          meta_title: string | null
          og_image_url: string | null
          price: number | null
          rejection_reason: string | null
          revenue_share_pct: number | null
          review_status: string | null
          short_description: string | null
          slug: string
          thumbnail_url: string | null
          title: string
          total_duration_minutes: number | null
          total_lessons: number | null
          updated_at: string | null
        }
        Insert: {
          avg_rating?: number | null
          category_id?: number | null
          certificate_template_id?: number | null
          certificate_threshold_pct?: number | null
          created_at?: string | null
          description?: string | null
          difficulty_level?: string | null
          discount_ends_at?: string | null
          discount_price?: number | null
          enrollment_count?: number | null
          id?: string
          instructor_id?: string | null
          intro_video_url?: string | null
          is_published?: boolean | null
          language?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          price?: number | null
          rejection_reason?: string | null
          revenue_share_pct?: number | null
          review_status?: string | null
          short_description?: string | null
          slug: string
          thumbnail_url?: string | null
          title: string
          total_duration_minutes?: number | null
          total_lessons?: number | null
          updated_at?: string | null
        }
        Update: {
          avg_rating?: number | null
          category_id?: number | null
          certificate_template_id?: number | null
          certificate_threshold_pct?: number | null
          created_at?: string | null
          description?: string | null
          difficulty_level?: string | null
          discount_ends_at?: string | null
          discount_price?: number | null
          enrollment_count?: number | null
          id?: string
          instructor_id?: string | null
          intro_video_url?: string | null
          is_published?: boolean | null
          language?: string | null
          meta_description?: string | null
          meta_title?: string | null
          og_image_url?: string | null
          price?: number | null
          rejection_reason?: string | null
          revenue_share_pct?: number | null
          review_status?: string | null
          short_description?: string | null
          slug?: string
          thumbnail_url?: string | null
          title?: string
          total_duration_minutes?: number | null
          total_lessons?: number | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "courses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courses_instructor_id_fkey"
            columns: ["instructor_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_slides: {
        Row: {
          countdown_target: string | null
          created_at: string | null
          cta_link: string | null
          cta_text: string | null
          id: string
          image_url: string | null
          is_active: boolean | null
          secondary_cta_link: string | null
          secondary_cta_text: string | null
          sort_order: number | null
          subtitle: string | null
          title: string
        }
        Insert: {
          countdown_target?: string | null
          created_at?: string | null
          cta_link?: string | null
          cta_text?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          secondary_cta_link?: string | null
          secondary_cta_text?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title: string
        }
        Update: {
          countdown_target?: string | null
          created_at?: string | null
          cta_link?: string | null
          cta_text?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean | null
          secondary_cta_link?: string | null
          secondary_cta_text?: string | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string
        }
        Relationships: []
      }
      lessons: {
        Row: {
          description: string | null
          duration_minutes: number | null
          id: string
          instructor_notes: string | null
          is_preview: boolean | null
          lesson_type: string | null
          resource_url: string | null
          section_id: string
          sort_order: number | null
          title: string
          video_platform: string | null
          video_url: string | null
        }
        Insert: {
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructor_notes?: string | null
          is_preview?: boolean | null
          lesson_type?: string | null
          resource_url?: string | null
          section_id: string
          sort_order?: number | null
          title: string
          video_platform?: string | null
          video_url?: string | null
        }
        Update: {
          description?: string | null
          duration_minutes?: number | null
          id?: string
          instructor_notes?: string | null
          is_preview?: boolean | null
          lesson_type?: string | null
          resource_url?: string | null
          section_id?: string
          sort_order?: number | null
          title?: string
          video_platform?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lessons_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "course_sections"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          comment: string | null
          course_id: string
          created_at: string | null
          id: string
          rating: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          course_id: string
          created_at?: string | null
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          course_id?: string
          created_at?: string | null
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          id: number
          key: string
          updated_at: string | null
          value: string | null
        }
        Insert: {
          id?: number
          key: string
          updated_at?: string | null
          value?: string | null
        }
        Update: {
          id?: number
          key?: string
          updated_at?: string | null
          value?: string | null
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          avatar_url: string | null
          batch: string | null
          blood_group: string | null
          country: string | null
          created_at: string | null
          current_job: string | null
          date_of_birth: string | null
          district: string | null
          division: string | null
          full_name: string | null
          graduation_year: number | null
          id: string
          is_active: boolean | null
          language_preference: string | null
          latitude: number | null
          longitude: number | null
          occupation: string | null
          phone: string | null
          referral_code: string | null
          referred_by: string | null
          roll_id: string | null
          theme_preference: string | null
          university: string | null
          updated_at: string | null
          username: string | null
        }
        Insert: {
          avatar_url?: string | null
          batch?: string | null
          blood_group?: string | null
          country?: string | null
          created_at?: string | null
          current_job?: string | null
          date_of_birth?: string | null
          district?: string | null
          division?: string | null
          full_name?: string | null
          graduation_year?: number | null
          id: string
          is_active?: boolean | null
          language_preference?: string | null
          latitude?: number | null
          longitude?: number | null
          occupation?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          roll_id?: string | null
          theme_preference?: string | null
          university?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          batch?: string | null
          blood_group?: string | null
          country?: string | null
          created_at?: string | null
          current_job?: string | null
          date_of_birth?: string | null
          district?: string | null
          division?: string | null
          full_name?: string | null
          graduation_year?: number | null
          id?: string
          is_active?: boolean | null
          language_preference?: string | null
          latitude?: number | null
          longitude?: number | null
          occupation?: string | null
          phone?: string | null
          referral_code?: string | null
          referred_by?: string | null
          roll_id?: string | null
          theme_preference?: string | null
          university?: string | null
          updated_at?: string | null
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "user_profiles_referred_by_fkey"
            columns: ["referred_by"]
            isOneToOne: false
            referencedRelation: "user_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          assigned_at?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "user_profiles"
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
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "chief_marketer"
        | "content_writer"
        | "instructor"
        | "student"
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
      app_role: [
        "super_admin",
        "admin",
        "chief_marketer",
        "content_writer",
        "instructor",
        "student",
      ],
    },
  },
} as const
