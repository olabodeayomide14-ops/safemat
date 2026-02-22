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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_question_usage: {
        Row: {
          answer: string | null
          created_at: string
          id: string
          question: string
          user_id: string
        }
        Insert: {
          answer?: string | null
          created_at?: string
          id?: string
          question: string
          user_id: string
        }
        Update: {
          answer?: string | null
          created_at?: string
          id?: string
          question?: string
          user_id?: string
        }
        Relationships: []
      }
      appointments: {
        Row: {
          appointment_date: string
          auto_scheduled: boolean
          created_at: string
          id: string
          location: string | null
          notes: string | null
          patient_id: string
          status: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          appointment_date: string
          auto_scheduled?: boolean
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          patient_id: string
          status?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          appointment_date?: string
          auto_scheduled?: boolean
          created_at?: string
          id?: string
          location?: string | null
          notes?: string | null
          patient_id?: string
          status?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      call_recordings: {
        Row: {
          call_type: string
          call_usage_id: string | null
          clinician_id: string
          created_at: string
          duration_seconds: number | null
          id: string
          patient_id: string
          recording_sid: string | null
          recording_url: string | null
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          transcription: string | null
        }
        Insert: {
          call_type?: string
          call_usage_id?: string | null
          clinician_id: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          patient_id: string
          recording_sid?: string | null
          recording_url?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          transcription?: string | null
        }
        Update: {
          call_type?: string
          call_usage_id?: string | null
          clinician_id?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          patient_id?: string
          recording_sid?: string | null
          recording_url?: string | null
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          transcription?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "call_recordings_call_usage_id_fkey"
            columns: ["call_usage_id"]
            isOneToOne: false
            referencedRelation: "call_usage"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "call_recordings_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      call_usage: {
        Row: {
          call_type: string
          clinician_id: string
          created_at: string
          duration_seconds: number | null
          id: string
          month_year: string
          patient_id: string
          user_id: string
        }
        Insert: {
          call_type?: string
          clinician_id: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          month_year: string
          patient_id: string
          user_id: string
        }
        Update: {
          call_type?: string
          clinician_id?: string
          created_at?: string
          duration_seconds?: number | null
          id?: string
          month_year?: string
          patient_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "call_usage_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_credit_usage: {
        Row: {
          created_at: string
          id: string
          messages_used: number
          month_year: string
          patient_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          messages_used?: number
          month_year: string
          patient_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          messages_used?: number
          month_year?: string
          patient_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_credit_usage_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          read_at: string | null
          receiver_id: string
          sender_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          read_at?: string | null
          receiver_id?: string
          sender_id?: string
        }
        Relationships: []
      }
      clinician_assignments: {
        Row: {
          assigned_by: string | null
          clinician_id: string
          created_at: string
          hospital_id: string | null
          id: string
          patient_id: string
        }
        Insert: {
          assigned_by?: string | null
          clinician_id: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id: string
        }
        Update: {
          assigned_by?: string | null
          clinician_id?: string
          created_at?: string
          hospital_id?: string | null
          id?: string
          patient_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "clinician_assignments_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clinician_assignments_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      clinician_profiles: {
        Row: {
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          avg_response_time_minutes: number | null
          bio: string | null
          created_at: string
          graduation_year: number | null
          hipaa_certification: string | null
          hospital_affiliation: string | null
          hospital_superior_email: string | null
          hospital_superior_name: string
          hospital_superior_phone: string
          id: string
          license_number: string
          medical_school: string | null
          rating_score: number | null
          rejection_reason: string | null
          specialization: string
          successful_conversations: number | null
          terms_accepted: boolean | null
          terms_accepted_at: string | null
          total_conversations: number | null
          updated_at: string
          user_id: string
          years_experience: number | null
        }
        Insert: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          avg_response_time_minutes?: number | null
          bio?: string | null
          created_at?: string
          graduation_year?: number | null
          hipaa_certification?: string | null
          hospital_affiliation?: string | null
          hospital_superior_email?: string | null
          hospital_superior_name: string
          hospital_superior_phone: string
          id?: string
          license_number: string
          medical_school?: string | null
          rating_score?: number | null
          rejection_reason?: string | null
          specialization: string
          successful_conversations?: number | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          total_conversations?: number | null
          updated_at?: string
          user_id: string
          years_experience?: number | null
        }
        Update: {
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          avg_response_time_minutes?: number | null
          bio?: string | null
          created_at?: string
          graduation_year?: number | null
          hipaa_certification?: string | null
          hospital_affiliation?: string | null
          hospital_superior_email?: string | null
          hospital_superior_name?: string
          hospital_superior_phone?: string
          id?: string
          license_number?: string
          medical_school?: string | null
          rating_score?: number | null
          rejection_reason?: string | null
          specialization?: string
          successful_conversations?: number | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          total_conversations?: number | null
          updated_at?: string
          user_id?: string
          years_experience?: number | null
        }
        Relationships: []
      }
      community_comments: {
        Row: {
          avatar_icon: string
          content: string
          created_at: string
          display_name: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          avatar_icon?: string
          content: string
          created_at?: string
          display_name?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          avatar_icon?: string
          content?: string
          created_at?: string
          display_name?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      community_likes: {
        Row: {
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      community_notifications: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          post_id: string | null
          read: boolean
          type: string
          user_id: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          post_id?: string | null
          read?: boolean
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          post_id?: string | null
          read?: boolean
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "community_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      community_posts: {
        Row: {
          avatar_icon: string
          content: string
          created_at: string
          display_name: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_icon?: string
          content: string
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_icon?: string
          content?: string
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      education_articles: {
        Row: {
          category: string
          content: string
          created_at: string
          created_by: string
          external_link: string | null
          id: string
          image_url: string | null
          pregnancy_week: number
          published: boolean
          summary: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          content: string
          created_at?: string
          created_by: string
          external_link?: string | null
          id?: string
          image_url?: string | null
          pregnancy_week: number
          published?: boolean
          summary?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          content?: string
          created_at?: string
          created_by?: string
          external_link?: string | null
          id?: string
          image_url?: string | null
          pregnancy_week?: number
          published?: boolean
          summary?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      escalations: {
        Row: {
          clinician_id: string
          created_at: string
          enrolling_doctor_id: string | null
          enrolling_doctor_notified_at: string | null
          enrolling_doctor_responded_at: string | null
          hospital_team_notified_at: string | null
          id: string
          patient_id: string
          reason: string
          resolution_notes: string | null
          resolved_at: string | null
          resolved_by: string | null
          risk_tier: number
          status: string
          updated_at: string
        }
        Insert: {
          clinician_id: string
          created_at?: string
          enrolling_doctor_id?: string | null
          enrolling_doctor_notified_at?: string | null
          enrolling_doctor_responded_at?: string | null
          hospital_team_notified_at?: string | null
          id?: string
          patient_id: string
          reason: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_tier?: number
          status?: string
          updated_at?: string
        }
        Update: {
          clinician_id?: string
          created_at?: string
          enrolling_doctor_id?: string | null
          enrolling_doctor_notified_at?: string | null
          enrolling_doctor_responded_at?: string | null
          hospital_team_notified_at?: string | null
          id?: string
          patient_id?: string
          reason?: string
          resolution_notes?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          risk_tier?: number
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      health_checkins: {
        Row: {
          ai_analysis: string | null
          created_at: string
          fetal_movement: string | null
          id: string
          notes: string | null
          patient_id: string
          risk_level: string | null
          symptoms: string[] | null
          user_id: string
          wellbeing_score: number
        }
        Insert: {
          ai_analysis?: string | null
          created_at?: string
          fetal_movement?: string | null
          id?: string
          notes?: string | null
          patient_id: string
          risk_level?: string | null
          symptoms?: string[] | null
          user_id: string
          wellbeing_score: number
        }
        Update: {
          ai_analysis?: string | null
          created_at?: string
          fetal_movement?: string | null
          id?: string
          notes?: string | null
          patient_id?: string
          risk_level?: string | null
          symptoms?: string[] | null
          user_id?: string
          wellbeing_score?: number
        }
        Relationships: [
          {
            foreignKeyName: "health_checkins_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      hospital_admins: {
        Row: {
          admin_type: string
          created_at: string
          hospital_id: string
          id: string
          user_id: string
        }
        Insert: {
          admin_type: string
          created_at?: string
          hospital_id: string
          id?: string
          user_id: string
        }
        Update: {
          admin_type?: string
          created_at?: string
          hospital_id?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "hospital_admins_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      hospitals: {
        Row: {
          address: string | null
          approval_status: string
          approved_at: string | null
          approved_by: string | null
          contact_person_name: string | null
          contact_person_phone: string | null
          created_at: string
          email: string | null
          hospital_type: string | null
          id: string
          license_number: string | null
          name: string
          num_beds: number | null
          phone: string | null
          registration_number: string | null
          rejection_reason: string | null
          submitted_by: string | null
          terms_accepted: boolean | null
          terms_accepted_at: string | null
          website: string | null
        }
        Insert: {
          address?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          contact_person_name?: string | null
          contact_person_phone?: string | null
          created_at?: string
          email?: string | null
          hospital_type?: string | null
          id?: string
          license_number?: string | null
          name: string
          num_beds?: number | null
          phone?: string | null
          registration_number?: string | null
          rejection_reason?: string | null
          submitted_by?: string | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          website?: string | null
        }
        Update: {
          address?: string | null
          approval_status?: string
          approved_at?: string | null
          approved_by?: string | null
          contact_person_name?: string | null
          contact_person_phone?: string | null
          created_at?: string
          email?: string | null
          hospital_type?: string | null
          id?: string
          license_number?: string | null
          name?: string
          num_beds?: number | null
          phone?: string | null
          registration_number?: string | null
          rejection_reason?: string | null
          submitted_by?: string | null
          terms_accepted?: boolean | null
          terms_accepted_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      medications: {
        Row: {
          created_at: string
          date: string
          id: string
          name: string
          patient_id: string
          taken: boolean
          time_of_day: string
          user_id: string
        }
        Insert: {
          created_at?: string
          date?: string
          id?: string
          name: string
          patient_id: string
          taken?: boolean
          time_of_day: string
          user_id: string
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          name?: string
          patient_id?: string
          taken?: boolean
          time_of_day?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "medications_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          appointment_alert: boolean
          checkin_reminder: boolean
          clinician_approval: boolean
          clinician_pending: boolean
          community_message: boolean
          created_at: string
          doctor_message: boolean
          hospital_approval: boolean
          id: string
          medication_reminder: boolean
          patient_alert: boolean
          patient_assigned: boolean
          patient_enrolled: boolean
          patient_message: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          appointment_alert?: boolean
          checkin_reminder?: boolean
          clinician_approval?: boolean
          clinician_pending?: boolean
          community_message?: boolean
          created_at?: string
          doctor_message?: boolean
          hospital_approval?: boolean
          id?: string
          medication_reminder?: boolean
          patient_alert?: boolean
          patient_assigned?: boolean
          patient_enrolled?: boolean
          patient_message?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          appointment_alert?: boolean
          checkin_reminder?: boolean
          clinician_approval?: boolean
          clinician_pending?: boolean
          community_message?: boolean
          created_at?: string
          doctor_message?: boolean
          hospital_approval?: boolean
          id?: string
          medication_reminder?: boolean
          patient_alert?: boolean
          patient_assigned?: boolean
          patient_enrolled?: boolean
          patient_message?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      patient_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string
          expires_at: string
          hospital_id: string
          id: string
          patient_id: string | null
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          code: string
          created_at?: string
          created_by: string
          expires_at?: string
          hospital_id: string
          id?: string
          patient_id?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          hospital_id?: string
          id?: string
          patient_id?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "patient_codes_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "patient_codes_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          blood_type: string | null
          created_at: string
          due_date: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          enrolled_by: string | null
          hospital_id: string | null
          id: string
          last_period_date: string | null
          onboarding_completed: boolean
          risk_level: string
          updated_at: string
          user_id: string
        }
        Insert: {
          blood_type?: string | null
          created_at?: string
          due_date?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          enrolled_by?: string | null
          hospital_id?: string | null
          id?: string
          last_period_date?: string | null
          onboarding_completed?: boolean
          risk_level?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          blood_type?: string | null
          created_at?: string
          due_date?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          enrolled_by?: string | null
          hospital_id?: string | null
          id?: string
          last_period_date?: string | null
          onboarding_completed?: boolean
          risk_level?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "patients_hospital_id_fkey"
            columns: ["hospital_id"]
            isOneToOne: false
            referencedRelation: "hospitals"
            referencedColumns: ["id"]
          },
        ]
      }
      point_gifts: {
        Row: {
          created_at: string
          id: string
          month_year: string
          points: number
          receiver_user_id: string
          sender_user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          month_year: string
          points: number
          receiver_user_id: string
          sender_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          month_year?: string
          points?: number
          receiver_user_id?: string
          sender_user_id?: string
        }
        Relationships: []
      }
      points_ledger: {
        Row: {
          created_at: string
          id: string
          patient_id: string
          points: number
          reason: string
          reference_id: string | null
          reference_type: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          patient_id: string
          points: number
          reason: string
          reference_id?: string | null
          reference_type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          patient_id?: string
          points?: number
          reason?: string
          reference_id?: string | null
          reference_type?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          community_display_name: string | null
          created_at: string
          full_name: string
          id: string
          phone: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          community_display_name?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          community_display_name?: string | null
          created_at?: string
          full_name?: string
          id?: string
          phone?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          user_id?: string
        }
        Relationships: []
      }
      reward_redemptions: {
        Row: {
          created_at: string
          digital_code: string | null
          fulfilled_at: string | null
          id: string
          patient_id: string
          points_spent: number
          reward_id: string
          shipping_status: string | null
          status: string
          user_id: string
        }
        Insert: {
          created_at?: string
          digital_code?: string | null
          fulfilled_at?: string | null
          id?: string
          patient_id: string
          points_spent: number
          reward_id: string
          shipping_status?: string | null
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          digital_code?: string | null
          fulfilled_at?: string | null
          id?: string
          patient_id?: string
          points_spent?: number
          reward_id?: string
          shipping_status?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reward_redemptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reward_redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          created_at: string
          delivery_timeline: string | null
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          points_required: number
          reward_type: string
        }
        Insert: {
          created_at?: string
          delivery_timeline?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          points_required: number
          reward_type?: string
        }
        Update: {
          created_at?: string
          delivery_timeline?: string | null
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          points_required?: number
          reward_type?: string
        }
        Relationships: []
      }
      streaks: {
        Row: {
          created_at: string
          current_streak: number
          id: string
          last_activity_date: string | null
          longest_streak: number
          patient_id: string
          streak_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          patient_id: string
          streak_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_streak?: number
          id?: string
          last_activity_date?: string | null
          longest_streak?: number
          patient_id?: string
          streak_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streaks_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          ai_credits_remaining: number
          call_credits_remaining: number
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          patient_id: string
          plan_type: string
          started_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          ai_credits_remaining?: number
          call_credits_remaining?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          patient_id: string
          plan_type?: string
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          ai_credits_remaining?: number
          call_credits_remaining?: number
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          patient_id?: string
          plan_type?: string
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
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
      vitals: {
        Row: {
          blood_sugar: number | null
          bp_diastolic: number | null
          bp_systolic: number | null
          created_at: string
          id: string
          patient_id: string
          temperature: number | null
          user_id: string
        }
        Insert: {
          blood_sugar?: number | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          id?: string
          patient_id: string
          temperature?: number | null
          user_id: string
        }
        Update: {
          blood_sugar?: number | null
          bp_diastolic?: number | null
          bp_systolic?: number | null
          created_at?: string
          id?: string
          patient_id?: string
          temperature?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vitals_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_clinician_patient_user_ids: {
        Args: { _clinician_id: string }
        Returns: string[]
      }
      get_patient_id_for_user: { Args: { _user_id: string }; Returns: string[] }
      get_patient_ids_for_clinician: {
        Args: { _clinician_id: string }
        Returns: string[]
      }
      get_patient_user_ids_for_hospital_admin: {
        Args: { _admin_user_id: string }
        Returns: string[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      validate_enrollment_code: {
        Args: { _code: string }
        Returns: {
          code_id: string
          hospital_id: string
          is_valid: boolean
        }[]
      }
    }
    Enums: {
      app_role:
        | "patient"
        | "hospital_primary_admin"
        | "hospital_secondary_admin"
        | "clinician"
        | "operator"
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
        "patient",
        "hospital_primary_admin",
        "hospital_secondary_admin",
        "clinician",
        "operator",
      ],
    },
  },
} as const
