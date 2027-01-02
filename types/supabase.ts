// Generated from the live Viberation schema.
//
// No migration count here on purpose — it goes stale on the next merge.
// `ls supabase/migrations/` is the answer.
//
// Produced by Supabase's own type generator, not the old scripts/gen-types.mjs
// stopgap. Regenerate with the Supabase CLI:
//   supabase gen types typescript --project-id <ref> > types/supabase.ts
// or via the Supabase MCP server's generate_typescript_types tool. Both call
// the same server-side generator, so they produce the same file.
//
// Do not hand-edit: the next regeneration overwrites the file.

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
      appreciations: {
        Row: {
          created_at: string
          id: string
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_kind"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appreciations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bookmarks: {
        Row: {
          created_at: string
          folder_name: string | null
          id: string
          model_id: string | null
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
        }
        Insert: {
          created_at?: string
          folder_name?: string | null
          id?: string
          model_id?: string | null
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
        }
        Update: {
          created_at?: string
          folder_name?: string | null
          id?: string
          model_id?: string | null
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_kind"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      collection_items: {
        Row: {
          collection_id: string
          id: string
          sort_order: number
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
        }
        Insert: {
          collection_id: string
          id?: string
          sort_order?: number
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
        }
        Update: {
          collection_id?: string
          id?: string
          sort_order?: number
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_kind"]
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          body_html: string | null
          category: string | null
          cover_alt: string
          cover_image: string | null
          created_at: string
          description: string | null
          id: string
          is_featured: boolean
          is_spotlight: boolean
          noindex: boolean
          published_at: string | null
          search_vector: unknown
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at: string
        }
        Insert: {
          body_html?: string | null
          category?: string | null
          cover_alt?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_spotlight?: boolean
          noindex?: boolean
          published_at?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          title: string
          updated_at?: string
        }
        Update: {
          body_html?: string | null
          category?: string | null
          cover_alt?: string
          cover_image?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_featured?: boolean
          is_spotlight?: boolean
          noindex?: boolean
          published_at?: string | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      comment_appreciations: {
        Row: {
          comment_id: string
          created_at: string
          user_id: string
        }
        Insert: {
          comment_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_appreciations_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_appreciations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          created_at: string
          hidden_at: string | null
          hidden_by: string | null
          id: string
          parent_id: string | null
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          updated_at: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          parent_id?: string | null
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          hidden_at?: string | null
          hidden_by?: string | null
          id?: string
          parent_id?: string | null
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_kind"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_hidden_by_fkey"
            columns: ["hidden_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      content: {
        Row: {
          announcement_kind: string | null
          audience: Database["public"]["Enums"]["docs_audience"] | null
          blocks: Json | null
          body: string | null
          body_html: string | null
          contributor_key: string | null
          cover_alt: string
          cover_image: string | null
          created_at: string
          id: string
          noindex: boolean
          pillar: Database["public"]["Enums"]["content_pillar"] | null
          published_at: string | null
          revised_at: string | null
          revision_note: string | null
          role_level: Database["public"]["Enums"]["role_level"] | null
          search_vector: unknown
          seo_description: string | null
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["content_status"]
          surfaced_at: string | null
          title: string
          type: Database["public"]["Enums"]["content_type"]
          updated_at: string
          view_count: number
        }
        Insert: {
          announcement_kind?: string | null
          audience?: Database["public"]["Enums"]["docs_audience"] | null
          blocks?: Json | null
          body?: string | null
          body_html?: string | null
          contributor_key?: string | null
          cover_alt?: string
          cover_image?: string | null
          created_at?: string
          id?: string
          noindex?: boolean
          pillar?: Database["public"]["Enums"]["content_pillar"] | null
          published_at?: string | null
          revised_at?: string | null
          revision_note?: string | null
          role_level?: Database["public"]["Enums"]["role_level"] | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["content_status"]
          surfaced_at?: string | null
          title: string
          type: Database["public"]["Enums"]["content_type"]
          updated_at?: string
          view_count?: number
        }
        Update: {
          announcement_kind?: string | null
          audience?: Database["public"]["Enums"]["docs_audience"] | null
          blocks?: Json | null
          body?: string | null
          body_html?: string | null
          contributor_key?: string | null
          cover_alt?: string
          cover_image?: string | null
          created_at?: string
          id?: string
          noindex?: boolean
          pillar?: Database["public"]["Enums"]["content_pillar"] | null
          published_at?: string | null
          revised_at?: string | null
          revision_note?: string | null
          role_level?: Database["public"]["Enums"]["role_level"] | null
          search_vector?: unknown
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["content_status"]
          surfaced_at?: string | null
          title?: string
          type?: Database["public"]["Enums"]["content_type"]
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      content_tags: {
        Row: {
          content_id: string
          tag_id: string
        }
        Insert: {
          content_id: string
          tag_id: string
        }
        Update: {
          content_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_tags_content_id_fkey"
            columns: ["content_id"]
            isOneToOne: false
            referencedRelation: "content"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "content_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      content_template_defaults: {
        Row: {
          content_type: string
          template_id: string
        }
        Insert: {
          content_type: string
          template_id: string
        }
        Update: {
          content_type?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "content_template_defaults_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "content_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      content_templates: {
        Row: {
          body: string
          built_in: boolean
          created_at: string
          description: string
          id: string
          name: string
          types: string[]
          updated_at: string
        }
        Insert: {
          body: string
          built_in?: boolean
          created_at?: string
          description?: string
          id?: string
          name: string
          types?: string[]
          updated_at?: string
        }
        Update: {
          body?: string
          built_in?: boolean
          created_at?: string
          description?: string
          id?: string
          name?: string
          types?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      design_token_history: {
        Row: {
          actor_name: string
          created_at: string
          created_by: string | null
          defaults: Json
          id: number
          summary: string
          tokens: Json
        }
        Insert: {
          actor_name: string
          created_at?: string
          created_by?: string | null
          defaults: Json
          id?: never
          summary: string
          tokens: Json
        }
        Update: {
          actor_name?: string
          created_at?: string
          created_by?: string | null
          defaults?: Json
          id?: never
          summary?: string
          tokens?: Json
        }
        Relationships: []
      }
      history_items: {
        Row: {
          id: string
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
          visited_at: string
        }
        Insert: {
          id?: string
          target_id: string
          target_type: Database["public"]["Enums"]["target_kind"]
          user_id: string
          visited_at?: string
        }
        Update: {
          id?: string
          target_id?: string
          target_type?: Database["public"]["Enums"]["target_kind"]
          user_id?: string
          visited_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "history_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          alt: string
          bytes: number
          collection: string
          created_at: string
          filename: string
          focal_point: string
          height: number | null
          id: string
          mime_type: string
          original_bytes: number
          path: string
          updated_at: string
          variants: Json
          width: number | null
        }
        Insert: {
          alt?: string
          bytes: number
          collection?: string
          created_at?: string
          filename: string
          focal_point?: string
          height?: number | null
          id: string
          mime_type: string
          original_bytes: number
          path: string
          updated_at?: string
          variants?: Json
          width?: number | null
        }
        Update: {
          alt?: string
          bytes?: number
          collection?: string
          created_at?: string
          filename?: string
          focal_point?: string
          height?: number | null
          id?: string
          mime_type?: string
          original_bytes?: number
          path?: string
          updated_at?: string
          variants?: Json
          width?: number | null
        }
        Relationships: []
      }
      onboarding_answers: {
        Row: {
          creating: string[]
          discovery: string | null
          display_name: string | null
          occupation: string | null
          updated_at: string
          usage: string | null
          user_id: string
        }
        Insert: {
          creating?: string[]
          discovery?: string | null
          display_name?: string | null
          occupation?: string | null
          updated_at?: string
          usage?: string | null
          user_id: string
        }
        Update: {
          creating?: string[]
          discovery?: string | null
          display_name?: string | null
          occupation?: string | null
          updated_at?: string
          usage?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "onboarding_answers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          app_role: Database["public"]["Enums"]["app_role"]
          avatar_path: string | null
          created_at: string
          email: string | null
          id: string
          layout_mode: Database["public"]["Enums"]["layout_mode"]
          onboarding_completed: boolean
          plan: Database["public"]["Enums"]["user_plan"]
          role_level: Database["public"]["Enums"]["role_level"]
          updated_at: string
          username: string | null
        }
        Insert: {
          app_role?: Database["public"]["Enums"]["app_role"]
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          id: string
          layout_mode?: Database["public"]["Enums"]["layout_mode"]
          onboarding_completed?: boolean
          plan?: Database["public"]["Enums"]["user_plan"]
          role_level?: Database["public"]["Enums"]["role_level"]
          updated_at?: string
          username?: string | null
        }
        Update: {
          app_role?: Database["public"]["Enums"]["app_role"]
          avatar_path?: string | null
          created_at?: string
          email?: string | null
          id?: string
          layout_mode?: Database["public"]["Enums"]["layout_mode"]
          onboarding_completed?: boolean
          plan?: Database["public"]["Enums"]["user_plan"]
          role_level?: Database["public"]["Enums"]["role_level"]
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      prompt_tags: {
        Row: {
          prompt_id: string
          tag_id: string
        }
        Insert: {
          prompt_id: string
          tag_id: string
        }
        Update: {
          prompt_id?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prompt_tags_prompt_id_fkey"
            columns: ["prompt_id"]
            isOneToOne: false
            referencedRelation: "prompts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prompt_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      prompts: {
        Row: {
          created_at: string
          id: string
          prompt_text: string
          title: string
          tool_id: string | null
          use_case_category: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          prompt_text: string
          title: string
          tool_id?: string | null
          use_case_category?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          prompt_text?: string
          title?: string
          tool_id?: string | null
          use_case_category?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "prompts_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      seo_settings_history: {
        Row: {
          actor_name: string
          created_at: string
          created_by: string | null
          id: number
          seo: Json
          summary: string
        }
        Insert: {
          actor_name: string
          created_at?: string
          created_by?: string | null
          id?: never
          seo: Json
          summary: string
        }
        Update: {
          actor_name?: string
          created_at?: string
          created_by?: string | null
          id?: never
          seo?: Json
          summary?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          ad_slots: Json
          badge_new_days: number
          badge_popular_views: number
          design_token_defaults: Json
          design_tokens: Json
          id: boolean
          seo: Json
          tool_badge_mode: string
          updated_at: string
        }
        Insert: {
          ad_slots?: Json
          badge_new_days?: number
          badge_popular_views?: number
          design_token_defaults?: Json
          design_tokens?: Json
          id?: boolean
          seo?: Json
          tool_badge_mode?: string
          updated_at?: string
        }
        Update: {
          ad_slots?: Json
          badge_new_days?: number
          badge_popular_views?: number
          design_token_defaults?: Json
          design_tokens?: Json
          id?: boolean
          seo?: Json
          tool_badge_mode?: string
          updated_at?: string
        }
        Relationships: []
      }
      skill_submissions: {
        Row: {
          agents: string[]
          category: Database["public"]["Enums"]["skill_category"]
          created_at: string
          decided_at: string | null
          description: string
          email: string | null
          id: string
          license: string
          manifest: string | null
          name: string
          note: string | null
          status: string
          tool_id: string | null
          url: string
        }
        Insert: {
          agents: string[]
          category: Database["public"]["Enums"]["skill_category"]
          created_at?: string
          decided_at?: string | null
          description: string
          email?: string | null
          id?: string
          license: string
          manifest?: string | null
          name: string
          note?: string | null
          status?: string
          tool_id?: string | null
          url: string
        }
        Update: {
          agents?: string[]
          category?: Database["public"]["Enums"]["skill_category"]
          created_at?: string
          decided_at?: string | null
          description?: string
          email?: string | null
          id?: string
          license?: string
          manifest?: string | null
          name?: string
          note?: string | null
          status?: string
          tool_id?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "skill_submissions_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          id: string
          kind: Database["public"]["Enums"]["tag_kind"]
          name: string
          slug: string
        }
        Insert: {
          id?: string
          kind?: Database["public"]["Enums"]["tag_kind"]
          name: string
          slug: string
        }
        Update: {
          id?: string
          kind?: Database["public"]["Enums"]["tag_kind"]
          name?: string
          slug?: string
        }
        Relationships: []
      }
      testimonials: {
        Row: {
          author_name: string
          consent_at: string
          created_at: string
          id: string
          initials: string | null
          location: string | null
          published: boolean
          quote: string
          quote_html: string | null
          role_level: Database["public"]["Enums"]["role_level"] | null
          sort_order: number
          source_url: string | null
          speaking_as: string | null
          updated_at: string
        }
        Insert: {
          author_name: string
          consent_at: string
          created_at?: string
          id?: string
          initials?: string | null
          location?: string | null
          published?: boolean
          quote: string
          quote_html?: string | null
          role_level?: Database["public"]["Enums"]["role_level"] | null
          sort_order?: number
          source_url?: string | null
          speaking_as?: string | null
          updated_at?: string
        }
        Update: {
          author_name?: string
          consent_at?: string
          created_at?: string
          id?: string
          initials?: string | null
          location?: string | null
          published?: boolean
          quote?: string
          quote_html?: string | null
          role_level?: Database["public"]["Enums"]["role_level"] | null
          sort_order?: number
          source_url?: string | null
          speaking_as?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      tool_clicks: {
        Row: {
          clicked_at: string
          id: string
          tool_id: string
        }
        Insert: {
          clicked_at?: string
          id?: string
          tool_id: string
        }
        Update: {
          clicked_at?: string
          id?: string
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_clicks_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_comparisons: {
        Row: {
          created_at: string
          id: string
          intro: string
          models_a: string[]
          models_b: string[]
          pick_a: string
          pick_b: string
          published: boolean
          slug: string
          tool_a_id: string
          tool_b_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          intro: string
          models_a?: string[]
          models_b?: string[]
          pick_a: string
          pick_b: string
          published?: boolean
          slug: string
          tool_a_id: string
          tool_b_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          intro?: string
          models_a?: string[]
          models_b?: string[]
          pick_a?: string
          pick_b?: string
          published?: boolean
          slug?: string
          tool_a_id?: string
          tool_b_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_comparisons_tool_a_id_fkey"
            columns: ["tool_a_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_comparisons_tool_b_id_fkey"
            columns: ["tool_b_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_links: {
        Row: {
          kind: Database["public"]["Enums"]["tool_link_kind"]
          linked_tool_id: string
          note: string | null
          sort_order: number
          tool_id: string
        }
        Insert: {
          kind: Database["public"]["Enums"]["tool_link_kind"]
          linked_tool_id: string
          note?: string | null
          sort_order?: number
          tool_id: string
        }
        Update: {
          kind?: Database["public"]["Enums"]["tool_link_kind"]
          linked_tool_id?: string
          note?: string | null
          sort_order?: number
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_links_linked_tool_id_fkey"
            columns: ["linked_tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_links_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_submissions: {
        Row: {
          category: Database["public"]["Enums"]["tool_category"] | null
          created_at: string
          decided_at: string | null
          description: string
          email: string | null
          id: string
          name: string
          note: string | null
          pricing: string
          status: string
          tool_id: string | null
          url: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["tool_category"] | null
          created_at?: string
          decided_at?: string | null
          description: string
          email?: string | null
          id?: string
          name: string
          note?: string | null
          pricing: string
          status?: string
          tool_id?: string | null
          url: string
        }
        Update: {
          category?: Database["public"]["Enums"]["tool_category"] | null
          created_at?: string
          decided_at?: string | null
          description?: string
          email?: string | null
          id?: string
          name?: string
          note?: string | null
          pricing?: string
          status?: string
          tool_id?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_submissions_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tool_tags: {
        Row: {
          tag_id: string
          tool_id: string
        }
        Insert: {
          tag_id: string
          tool_id: string
        }
        Update: {
          tag_id?: string
          tool_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tool_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tool_tags_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
        ]
      }
      tools: {
        Row: {
          badge: Database["public"]["Enums"]["tool_badge"] | null
          best_for: Database["public"]["Enums"]["role_level"] | null
          bookmark_count: number
          category: Database["public"]["Enums"]["tool_category"]
          comparison_ready: boolean
          created_at: string
          description: string | null
          description_html: string | null
          editor_pick: boolean
          github_repo: string | null
          id: string
          is_affiliate: boolean
          key_facts: Json
          model_best_for: Json
          name: string
          openrouter_family: string | null
          openrouter_id: string | null
          outbound_url: string
          platform: string[]
          pricing_tier: string | null
          revised_at: string | null
          revision_note: string | null
          search_vector: unknown
          skill_agents_excluded: string[]
          skill_category: Database["public"]["Enums"]["skill_category"] | null
          skills_sh_source: string | null
          slug: string
          surfaced_at: string | null
          tagline: string | null
          updated_at: string
          view_count: number
        }
        Insert: {
          badge?: Database["public"]["Enums"]["tool_badge"] | null
          best_for?: Database["public"]["Enums"]["role_level"] | null
          bookmark_count?: number
          category: Database["public"]["Enums"]["tool_category"]
          comparison_ready?: boolean
          created_at?: string
          description?: string | null
          description_html?: string | null
          editor_pick?: boolean
          github_repo?: string | null
          id?: string
          is_affiliate?: boolean
          key_facts?: Json
          model_best_for?: Json
          name: string
          openrouter_family?: string | null
          openrouter_id?: string | null
          outbound_url?: string
          platform?: string[]
          pricing_tier?: string | null
          revised_at?: string | null
          revision_note?: string | null
          search_vector?: unknown
          skill_agents_excluded?: string[]
          skill_category?: Database["public"]["Enums"]["skill_category"] | null
          skills_sh_source?: string | null
          slug: string
          surfaced_at?: string | null
          tagline?: string | null
          updated_at?: string
          view_count?: number
        }
        Update: {
          badge?: Database["public"]["Enums"]["tool_badge"] | null
          best_for?: Database["public"]["Enums"]["role_level"] | null
          bookmark_count?: number
          category?: Database["public"]["Enums"]["tool_category"]
          comparison_ready?: boolean
          created_at?: string
          description?: string | null
          description_html?: string | null
          editor_pick?: boolean
          github_repo?: string | null
          id?: string
          is_affiliate?: boolean
          key_facts?: Json
          model_best_for?: Json
          name?: string
          openrouter_family?: string | null
          openrouter_id?: string | null
          outbound_url?: string
          platform?: string[]
          pricing_tier?: string | null
          revised_at?: string | null
          revision_note?: string | null
          search_vector?: unknown
          skill_agents_excluded?: string[]
          skill_category?: Database["public"]["Enums"]["skill_category"] | null
          skills_sh_source?: string | null
          slug?: string
          surfaced_at?: string | null
          tagline?: string | null
          updated_at?: string
          view_count?: number
        }
        Relationships: []
      }
      welcome_emails: {
        Row: {
          created_at: string
          last_step: number
          next_send_at: string | null
          unsubscribed_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          last_step: number
          next_send_at?: string | null
          unsubscribed_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          last_step?: number
          next_send_at?: string | null
          unsubscribed_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "welcome_emails_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      wizard_progress: {
        Row: {
          checklist_state: Json
          id: string
          step_index: number
          updated_at: string
          user_id: string
          wizard_id: string
        }
        Insert: {
          checklist_state?: Json
          id?: string
          step_index?: number
          updated_at?: string
          user_id: string
          wizard_id: string
        }
        Update: {
          checklist_state?: Json
          id?: string
          step_index?: number
          updated_at?: string
          user_id?: string
          wizard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wizard_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wizard_progress_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      wizard_recommended_tools: {
        Row: {
          tool_id: string
          wizard_id: string
        }
        Insert: {
          tool_id: string
          wizard_id: string
        }
        Update: {
          tool_id?: string
          wizard_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wizard_recommended_tools_tool_id_fkey"
            columns: ["tool_id"]
            isOneToOne: false
            referencedRelation: "tools"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wizard_recommended_tools_wizard_id_fkey"
            columns: ["wizard_id"]
            isOneToOne: false
            referencedRelation: "wizards"
            referencedColumns: ["id"]
          },
        ]
      }
      wizards: {
        Row: {
          created_at: string
          description: string | null
          id: string
          kind: Database["public"]["Enums"]["wizard_kind"]
          reusable: boolean
          role_level: Database["public"]["Enums"]["role_level"] | null
          slug: string
          status: Database["public"]["Enums"]["wizard_status"]
          steps: Json
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["wizard_kind"]
          reusable?: boolean
          role_level?: Database["public"]["Enums"]["role_level"] | null
          slug: string
          status?: Database["public"]["Enums"]["wizard_status"]
          steps?: Json
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["wizard_kind"]
          reusable?: boolean
          role_level?: Database["public"]["Enums"]["role_level"] | null
          slug?: string
          status?: Database["public"]["Enums"]["wizard_status"]
          steps?: Json
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_welcome_emails: {
        Args: { p_limit?: number; p_secret: string }
        Returns: {
          creating: string[]
          display_name: string
          email: string
          role_level: Database["public"]["Enums"]["role_level"]
          step: number
          unsubscribe_sig: string
          user_id: string
        }[]
      }
      increment_content_views: {
        Args: { content_slug: string }
        Returns: undefined
      }
      increment_tool_views: { Args: { tool_slug: string }; Returns: undefined }
      is_staff: { Args: never; Returns: boolean }
      new_members_for_digest: {
        Args: { p_secret: string }
        Returns: {
          created_at: string
          email: string
          role_level: Database["public"]["Enums"]["role_level"]
          user_id: string
          username: string
        }[]
      }
      search_all: {
        Args: { q: string; result_limit?: number }
        Returns: {
          id: string
          kind: string
          rank: number
        }[]
      }
      save_collection: {
        Args: { p_id: string | null; p_tool_ids: string[]; p_values: Json }
        Returns: string
      }
      set_app_role: {
        Args: {
          new_role: Database["public"]["Enums"]["app_role"]
          target_user: string
        }
        Returns: undefined
      }
      start_welcome_emails: {
        Args: never
        Returns: {
          unsubscribe_sig: string
        }[]
      }
      unsubscribe_welcome_emails: {
        Args: { p_sig: string; p_user: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "member" | "admin" | "super_admin"
      content_pillar:
        | "fundamentals"
        | "context_engineering"
        | "prompt_engineering"
        | "tool_reviews"
        | "walkthroughs"
        | "founder_playbook"
      content_status: "draft" | "published"
      content_type:
        | "article"
        | "guide"
        | "cheatsheet"
        | "course_link"
        | "help_article"
        | "role_guide"
        | "announcement"
      docs_audience: "enduser" | "author" | "admin" | "seller"
      layout_mode: "essentials" | "advanced"
      role_level: "beginner" | "intermediate" | "expert"
      skill_category:
        | "design_ui"
        | "frontend"
        | "backend_apis"
        | "testing_qa"
        | "code_review"
        | "debugging"
        | "planning_workflow"
        | "docs_writing"
        | "data_analysis"
        | "devops_deploy"
        | "security"
        | "marketing_content"
        | "documents_office"
      tag_kind: "facet" | "audience" | "pricing" | "use_case"
      target_kind: "tool" | "content" | "prompt" | "collection" | "wizard"
      tool_badge: "new" | "popular"
      tool_category:
        | "models"
        | "agents"
        | "chats"
        | "desktop_apps"
        | "app_builders"
        | "hosting"
        | "skills"
        | "mcp_servers"
        | "plugins"
        | "frameworks"
        | "clis"
        | "ides"
        | "terminals"
        | "tools"
        | "utilities"
        | "templates"
        | "workflows"
      tool_link_kind: "official" | "runs_in" | "pairs_with"
      user_plan: "free" | "pro"
      wizard_kind: "wizard" | "setup" | "path"
      wizard_status: "draft" | "published"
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
      app_role: ["member", "admin", "super_admin"],
      content_pillar: [
        "fundamentals",
        "context_engineering",
        "prompt_engineering",
        "tool_reviews",
        "walkthroughs",
        "founder_playbook",
      ],
      content_status: ["draft", "published"],
      content_type: [
        "article",
        "guide",
        "cheatsheet",
        "course_link",
        "help_article",
        "role_guide",
        "announcement",
      ],
      docs_audience: ["enduser", "author", "admin", "seller"],
      layout_mode: ["essentials", "advanced"],
      role_level: ["beginner", "intermediate", "expert"],
      skill_category: [
        "design_ui",
        "frontend",
        "backend_apis",
        "testing_qa",
        "code_review",
        "debugging",
        "planning_workflow",
        "docs_writing",
        "data_analysis",
        "devops_deploy",
        "security",
        "marketing_content",
        "documents_office",
      ],
      tag_kind: ["facet", "audience", "pricing", "use_case"],
      target_kind: ["tool", "content", "prompt", "collection", "wizard"],
      tool_badge: ["new", "popular"],
      tool_category: [
        "models",
        "agents",
        "chats",
        "desktop_apps",
        "app_builders",
        "hosting",
        "skills",
        "mcp_servers",
        "plugins",
        "frameworks",
        "clis",
        "ides",
        "terminals",
        "tools",
        "utilities",
        "templates",
        "workflows",
      ],
      tool_link_kind: ["official", "runs_in", "pairs_with"],
      user_plan: ["free", "pro"],
      wizard_kind: ["wizard", "setup", "path"],
      wizard_status: ["draft", "published"],
    },
  },
} as const
