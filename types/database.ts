export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      affirmation_links: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          label: string | null;
          owner_id: string;
          token: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string | null;
          owner_id: string;
          token: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          label?: string | null;
          owner_id?: string;
          token?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      affirmation_notes: {
        Row: {
          author_name: string | null;
          body: string;
          created_at: string;
          id: string;
          link_id: string;
        };
        ComputedFields: never;
        Insert: {
          author_name?: string | null;
          body: string;
          created_at?: string;
          id?: string;
          link_id: string;
        };
        Update: {
          author_name?: string | null;
          body?: string;
          created_at?: string;
          id?: string;
          link_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "affirmation_notes_link_id_fkey";
            columns: ["link_id"];
            isOneToOne: false;
            referencedRelation: "affirmation_links";
            referencedColumns: ["id"];
          },
        ];
      };
      bug_list_access: {
        Row: {
          created_at: string;
          id: boolean;
          passcode_hash: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: boolean;
          passcode_hash: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: boolean;
          passcode_hash?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      bug_reports: {
        Row: {
          created_at: string;
          description: string;
          id: string;
          page_path: string | null;
          reporter_id: string | null;
          status: string;
          updated_at: string;
          user_agent: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description: string;
          id?: string;
          page_path?: string | null;
          reporter_id?: string | null;
          status?: string;
          updated_at?: string;
          user_agent?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string;
          id?: string;
          page_path?: string | null;
          reporter_id?: string | null;
          status?: string;
          updated_at?: string;
          user_agent?: string | null;
        };
        Relationships: [];
      };
      contributor_drive_connections: {
        Row: {
          created_at: string;
          drive_folder_id: string | null;
          encrypted_refresh_token: string;
          encryption_key_version: number;
          google_account_email: string | null;
          google_account_sub: string | null;
          id: string;
          staging_folder_id: string | null;
          status: string;
          token_auth_tag: string;
          token_iv: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          drive_folder_id?: string | null;
          encrypted_refresh_token: string;
          encryption_key_version?: number;
          google_account_email?: string | null;
          google_account_sub?: string | null;
          id?: string;
          staging_folder_id?: string | null;
          status?: string;
          token_auth_tag: string;
          token_iv: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          drive_folder_id?: string | null;
          encrypted_refresh_token?: string;
          encryption_key_version?: number;
          google_account_email?: string | null;
          google_account_sub?: string | null;
          id?: string;
          staging_folder_id?: string | null;
          status?: string;
          token_auth_tag?: string;
          token_iv?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      contributor_links: {
        Row: {
          contributor_id: string;
          event_type: string;
          id: string;
          linked_at: string;
          linked_by: string;
          note: string | null;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          contributor_id: string;
          event_type?: string;
          id?: string;
          linked_at?: string;
          linked_by: string;
          note?: string | null;
          user_id: string;
        };
        Update: {
          contributor_id?: string;
          event_type?: string;
          id?: string;
          linked_at?: string;
          linked_by?: string;
          note?: string | null;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "contributor_links_contributor_id_fkey";
            columns: ["contributor_id"];
            isOneToOne: false;
            referencedRelation: "contributors";
            referencedColumns: ["id"];
          },
        ];
      };
      contributors: {
        Row: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          avatar_emoji: string | null;
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          created_by: string;
          display_name: string;
          home_country_code: string | null;
          id: string;
          linked_user_id: string | null;
          public_slug: string | null;
          public_status: Database["public"]["Enums"]["contributor_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          attribution_type?: Database["public"]["Enums"]["attribution_type"];
          avatar_emoji?: string | null;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          created_by: string;
          display_name: string;
          home_country_code?: string | null;
          id?: string;
          linked_user_id?: string | null;
          public_slug?: string | null;
          public_status?: Database["public"]["Enums"]["contributor_status"];
          updated_at?: string;
        };
        Update: {
          attribution_type?: Database["public"]["Enums"]["attribution_type"];
          avatar_emoji?: string | null;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          created_by?: string;
          display_name?: string;
          home_country_code?: string | null;
          id?: string;
          linked_user_id?: string | null;
          public_slug?: string | null;
          public_status?: Database["public"]["Enums"]["contributor_status"];
          updated_at?: string;
        };
        Relationships: [];
      };
      countries: {
        Row: {
          active: boolean;
          code: string;
          created_at: string;
          currency_code: string;
          id: string;
          journey_max_latitude: number | null;
          journey_max_longitude: number | null;
          journey_min_latitude: number | null;
          journey_min_longitude: number | null;
          name: string;
          name_zh_cn: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          code: string;
          created_at?: string;
          currency_code: string;
          id?: string;
          journey_max_latitude?: number | null;
          journey_max_longitude?: number | null;
          journey_min_latitude?: number | null;
          journey_min_longitude?: number | null;
          name: string;
          name_zh_cn?: string | null;
          slug: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          code?: string;
          created_at?: string;
          currency_code?: string;
          id?: string;
          journey_max_latitude?: number | null;
          journey_max_longitude?: number | null;
          journey_min_latitude?: number | null;
          journey_min_longitude?: number | null;
          name?: string;
          name_zh_cn?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      destinations: {
        Row: {
          active: boolean;
          created_at: string;
          id: string;
          name: string;
          name_zh_cn: string | null;
          region_id: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          id?: string;
          name: string;
          name_zh_cn?: string | null;
          region_id: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          id?: string;
          name?: string;
          name_zh_cn?: string | null;
          region_id?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "destinations_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["id"];
          },
        ];
      };
      editorial_actions: {
        Row: {
          action_type: string;
          created_at: string;
          editor_id: string | null;
          id: string;
          revision_id: string | null;
          story_id: string;
          summary: string;
        };
        ComputedFields: never;
        Insert: {
          action_type: string;
          created_at?: string;
          editor_id?: string | null;
          id?: string;
          revision_id?: string | null;
          story_id: string;
          summary: string;
        };
        Update: {
          action_type?: string;
          created_at?: string;
          editor_id?: string | null;
          id?: string;
          revision_id?: string | null;
          story_id?: string;
          summary?: string;
        };
        Relationships: [
          {
            foreignKeyName: "editorial_actions_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "editorial_actions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      expense_categories: {
        Row: {
          active: boolean;
          created_at: string;
          description: string | null;
          id: string;
          name: string;
          name_zh_cn: string | null;
          slug: string;
          sort_order: number;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          name: string;
          name_zh_cn?: string | null;
          slug: string;
          sort_order?: number;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          description?: string | null;
          id?: string;
          name?: string;
          name_zh_cn?: string | null;
          slug?: string;
          sort_order?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      moderation_action_notes: {
        Row: {
          action_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          internal_note: string;
        };
        ComputedFields: never;
        Insert: {
          action_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note: string;
        };
        Update: {
          action_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note?: string;
        };
        Relationships: [
          {
            foreignKeyName: "moderation_action_notes_action_id_fkey";
            columns: ["action_id"];
            isOneToOne: false;
            referencedRelation: "moderation_actions";
            referencedColumns: ["id"];
          },
        ];
      };
      moderation_actions: {
        Row: {
          auto_published: boolean;
          created_at: string;
          id: string;
          moderator_id: string | null;
          new_status: Database["public"]["Enums"]["story_revision_status"];
          previous_status: Database["public"]["Enums"]["story_revision_status"];
          revision_id: string;
          story_id: string;
          user_facing_reason: string | null;
        };
        ComputedFields: never;
        Insert: {
          auto_published?: boolean;
          created_at?: string;
          id?: string;
          moderator_id?: string | null;
          new_status: Database["public"]["Enums"]["story_revision_status"];
          previous_status: Database["public"]["Enums"]["story_revision_status"];
          revision_id: string;
          story_id: string;
          user_facing_reason?: string | null;
        };
        Update: {
          auto_published?: boolean;
          created_at?: string;
          id?: string;
          moderator_id?: string | null;
          new_status?: Database["public"]["Enums"]["story_revision_status"];
          previous_status?: Database["public"]["Enums"]["story_revision_status"];
          revision_id?: string;
          story_id?: string;
          user_facing_reason?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "moderation_actions_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "moderation_actions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      notifications: {
        Row: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          read_at: string | null;
          reason: string | null;
          recipient_user_id: string;
          revision_id: string;
          story_id: string;
          story_slug: string;
          story_title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          read_at?: string | null;
          reason?: string | null;
          recipient_user_id: string;
          revision_id: string;
          story_id: string;
          story_slug: string;
          story_title: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: Database["public"]["Enums"]["notification_kind"];
          read_at?: string | null;
          reason?: string | null;
          recipient_user_id?: string;
          revision_id?: string;
          story_id?: string;
          story_slug?: string;
          story_title?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "notifications_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_emoji: string | null;
          avatar_path: string | null;
          bio: string | null;
          created_at: string;
          display_name: string;
          home_country_code: string;
          id: string;
          public_profile_enabled: boolean;
          public_slug: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_emoji?: string | null;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          home_country_code?: string;
          id: string;
          public_profile_enabled?: boolean;
          public_slug?: string | null;
          updated_at?: string;
        };
        Update: {
          avatar_emoji?: string | null;
          avatar_path?: string | null;
          bio?: string | null;
          created_at?: string;
          display_name?: string;
          home_country_code?: string;
          id?: string;
          public_profile_enabled?: boolean;
          public_slug?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      rate_limits: {
        Row: {
          attempt_count: number;
          created_at: string;
          key_hash: string;
          scope: string;
          updated_at: string;
          window_started_at: string;
        };
        ComputedFields: never;
        Insert: {
          attempt_count?: number;
          created_at?: string;
          key_hash: string;
          scope: string;
          updated_at?: string;
          window_started_at?: string;
        };
        Update: {
          attempt_count?: number;
          created_at?: string;
          key_hash?: string;
          scope?: string;
          updated_at?: string;
          window_started_at?: string;
        };
        Relationships: [];
      };
      regions: {
        Row: {
          active: boolean;
          country_id: string;
          created_at: string;
          id: string;
          island_or_grouping: string | null;
          name: string;
          name_zh_cn: string | null;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          country_id: string;
          created_at?: string;
          id?: string;
          island_or_grouping?: string | null;
          name: string;
          name_zh_cn?: string | null;
          slug: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          country_id?: string;
          created_at?: string;
          id?: string;
          island_or_grouping?: string | null;
          name?: string;
          name_zh_cn?: string | null;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regions_country_id_fkey";
            columns: ["country_id"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["id"];
          },
        ];
      };
      stories: {
        Row: {
          archived_at: string | null;
          assigned_editor_id: string | null;
          consent_revoked_at: string | null;
          consent_revoked_by: string | null;
          contributor_id: string;
          country_id: string;
          created_at: string;
          created_by: string | null;
          current_draft_revision_id: string | null;
          id: string;
          journey_label: string | null;
          journey_latitude: number | null;
          journey_longitude: number | null;
          kept_private_at: string | null;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          owner_user_id: string | null;
          parent_story_id: string | null;
          published_at: string | null;
          published_revision_id: string | null;
          slug: string;
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          submitted_at: string | null;
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["story_visibility"];
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          assigned_editor_id?: string | null;
          consent_revoked_at?: string | null;
          consent_revoked_by?: string | null;
          contributor_id: string;
          country_id: string;
          created_at?: string;
          created_by?: string | null;
          current_draft_revision_id?: string | null;
          id?: string;
          journey_label?: string | null;
          journey_latitude?: number | null;
          journey_longitude?: number | null;
          kept_private_at?: string | null;
          lifecycle_status?: Database["public"]["Enums"]["story_lifecycle_status"];
          owner_user_id?: string | null;
          parent_story_id?: string | null;
          published_at?: string | null;
          published_revision_id?: string | null;
          slug: string;
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          submitted_at?: string | null;
          updated_at?: string;
          version?: number;
          visibility?: Database["public"]["Enums"]["story_visibility"];
        };
        Update: {
          archived_at?: string | null;
          assigned_editor_id?: string | null;
          consent_revoked_at?: string | null;
          consent_revoked_by?: string | null;
          contributor_id?: string;
          country_id?: string;
          created_at?: string;
          created_by?: string | null;
          current_draft_revision_id?: string | null;
          id?: string;
          journey_label?: string | null;
          journey_latitude?: number | null;
          journey_longitude?: number | null;
          kept_private_at?: string | null;
          lifecycle_status?: Database["public"]["Enums"]["story_lifecycle_status"];
          owner_user_id?: string | null;
          parent_story_id?: string | null;
          published_at?: string | null;
          published_revision_id?: string | null;
          slug?: string;
          source_kind?: Database["public"]["Enums"]["story_source_kind"];
          submitted_at?: string | null;
          updated_at?: string;
          version?: number;
          visibility?: Database["public"]["Enums"]["story_visibility"];
        };
        Relationships: [
          {
            foreignKeyName: "stories_contributor_id_fkey";
            columns: ["contributor_id"];
            isOneToOne: false;
            referencedRelation: "contributors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_country_id_fkey";
            columns: ["country_id"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_current_draft_revision_id_fkey";
            columns: ["current_draft_revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_parent_story_id_fkey";
            columns: ["parent_story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stories_published_revision_id_fkey";
            columns: ["published_revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_drive_folders: {
        Row: {
          created_at: string;
          drive_folder_id: string;
          folder_name: string;
          owner_user_id: string;
          story_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          drive_folder_id: string;
          folder_name: string;
          owner_user_id: string;
          story_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          drive_folder_id?: string;
          folder_name?: string;
          owner_user_id?: string;
          story_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_drive_folders_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: true;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_launch_verifications: {
        Row: {
          created_at: string;
          desktop_checked: boolean;
          id: string;
          mobile_checked: boolean;
          note: string | null;
          revision_id: string;
          story_id: string;
          verified_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          desktop_checked?: boolean;
          id?: string;
          mobile_checked?: boolean;
          note?: string | null;
          revision_id: string;
          story_id: string;
          verified_by?: string | null;
        };
        Update: {
          created_at?: string;
          desktop_checked?: boolean;
          id?: string;
          mobile_checked?: boolean;
          note?: string | null;
          revision_id?: string;
          story_id?: string;
          verified_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "story_launch_verifications_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_launch_verifications_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_media: {
        Row: {
          approved_public_storage_path: string | null;
          created_at: string;
          deleted_at: string | null;
          drive_folder_id: string | null;
          drive_full_file_id: string | null;
          drive_full_folder_id: string | null;
          drive_processed_file_id: string | null;
          error_code: string | null;
          failure_reason: string | null;
          full_file_size_bytes: number | null;
          full_height: number | null;
          full_mime_type: string | null;
          full_width: number | null;
          id: string;
          metadata_removed_at: string | null;
          original_deleted_at: string | null;
          owner_user_id: string | null;
          private_storage_path: string | null;
          processed_file_size_bytes: number | null;
          processed_height: number | null;
          processed_mime_type: string | null;
          processed_private_storage_path: string | null;
          processed_width: number | null;
          processing_started_at: string | null;
          processing_state: Database["public"]["Enums"]["story_media_processing_state"];
          reserved_for_revision_id: string | null;
          sha256: string | null;
          source_file_size_bytes: number | null;
          source_height: number | null;
          source_mime_type: string;
          source_width: number | null;
          storage_backend: string;
          story_id: string;
          uploaded_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_public_storage_path?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          drive_folder_id?: string | null;
          drive_full_file_id?: string | null;
          drive_full_folder_id?: string | null;
          drive_processed_file_id?: string | null;
          error_code?: string | null;
          failure_reason?: string | null;
          full_file_size_bytes?: number | null;
          full_height?: number | null;
          full_mime_type?: string | null;
          full_width?: number | null;
          id?: string;
          metadata_removed_at?: string | null;
          original_deleted_at?: string | null;
          owner_user_id?: string | null;
          private_storage_path?: string | null;
          processed_file_size_bytes?: number | null;
          processed_height?: number | null;
          processed_mime_type?: string | null;
          processed_private_storage_path?: string | null;
          processed_width?: number | null;
          processing_started_at?: string | null;
          processing_state?: Database["public"]["Enums"]["story_media_processing_state"];
          reserved_for_revision_id?: string | null;
          sha256?: string | null;
          source_file_size_bytes?: number | null;
          source_height?: number | null;
          source_mime_type: string;
          source_width?: number | null;
          storage_backend?: string;
          story_id: string;
          uploaded_by?: string | null;
        };
        Update: {
          approved_public_storage_path?: string | null;
          created_at?: string;
          deleted_at?: string | null;
          drive_folder_id?: string | null;
          drive_full_file_id?: string | null;
          drive_full_folder_id?: string | null;
          drive_processed_file_id?: string | null;
          error_code?: string | null;
          failure_reason?: string | null;
          full_file_size_bytes?: number | null;
          full_height?: number | null;
          full_mime_type?: string | null;
          full_width?: number | null;
          id?: string;
          metadata_removed_at?: string | null;
          original_deleted_at?: string | null;
          owner_user_id?: string | null;
          private_storage_path?: string | null;
          processed_file_size_bytes?: number | null;
          processed_height?: number | null;
          processed_mime_type?: string | null;
          processed_private_storage_path?: string | null;
          processed_width?: number | null;
          processing_started_at?: string | null;
          processing_state?: Database["public"]["Enums"]["story_media_processing_state"];
          reserved_for_revision_id?: string | null;
          sha256?: string | null;
          source_file_size_bytes?: number | null;
          source_height?: number | null;
          source_mime_type?: string;
          source_width?: number | null;
          storage_backend?: string;
          story_id?: string;
          uploaded_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "story_media_reserved_for_revision_id_fkey";
            columns: ["reserved_for_revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_media_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_media_card_sizes: {
        Row: {
          created_at: string;
          drive_file_id: string;
          file_size_bytes: number;
          id: string;
          media_id: string;
          sha256: string;
          source_drive_file_id: string;
          updated_at: string;
          width: number;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          drive_file_id: string;
          file_size_bytes: number;
          id?: string;
          media_id: string;
          sha256: string;
          source_drive_file_id: string;
          updated_at?: string;
          width: number;
        };
        Update: {
          created_at?: string;
          drive_file_id?: string;
          file_size_bytes?: number;
          id?: string;
          media_id?: string;
          sha256?: string;
          source_drive_file_id?: string;
          updated_at?: string;
          width?: number;
        };
        Relationships: [
          {
            foreignKeyName: "story_media_card_sizes_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "story_media";
            referencedColumns: ["id"];
          },
        ];
      };
      story_media_move_jobs: {
        Row: {
          created_at: string;
          direction: string;
          error_code: string | null;
          id: string;
          media_id: string;
          new_drive_file_id: string | null;
          new_drive_folder_id: string | null;
          old_deleted_at: string | null;
          old_private_storage_path: string | null;
          old_processed_private_storage_path: string | null;
          old_public_storage_path: string | null;
          run_id: string;
          status: string;
          story_id: string;
          switched_at: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction?: string;
          error_code?: string | null;
          id?: string;
          media_id: string;
          new_drive_file_id?: string | null;
          new_drive_folder_id?: string | null;
          old_deleted_at?: string | null;
          old_private_storage_path?: string | null;
          old_processed_private_storage_path?: string | null;
          old_public_storage_path?: string | null;
          run_id: string;
          status?: string;
          story_id: string;
          switched_at?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          direction?: string;
          error_code?: string | null;
          id?: string;
          media_id?: string;
          new_drive_file_id?: string | null;
          new_drive_folder_id?: string | null;
          old_deleted_at?: string | null;
          old_private_storage_path?: string | null;
          old_processed_private_storage_path?: string | null;
          old_public_storage_path?: string | null;
          run_id?: string;
          status?: string;
          story_id?: string;
          switched_at?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_media_move_jobs_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "story_media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_media_move_jobs_run_id_fkey";
            columns: ["run_id"];
            isOneToOne: false;
            referencedRelation: "story_media_move_runs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_media_move_jobs_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_media_move_runs: {
        Row: {
          created_at: string;
          direction: string;
          finished_at: string | null;
          id: string;
          last_activity_at: string;
          status: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          direction?: string;
          finished_at?: string | null;
          id?: string;
          last_activity_at?: string;
          status?: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          direction?: string;
          finished_at?: string | null;
          id?: string;
          last_activity_at?: string;
          status?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      story_media_public_copy_attempts: {
        Row: {
          approval_attempt_id: string;
          attempt_count: number;
          content_hash: string;
          created_at: string;
          error_code: string | null;
          id: string;
          media_id: string;
          public_object_claimed_at: string | null;
          public_object_removed_at: string | null;
          public_path: string;
          resolution: string | null;
          resolved_at: string | null;
          revision_id: string;
          status: string;
          updated_at: string;
          _public_copy_is_removable: boolean | null;
        };
        ComputedFields: "_public_copy_is_removable";
        Insert: {
          approval_attempt_id: string;
          attempt_count?: number;
          content_hash: string;
          created_at?: string;
          error_code?: string | null;
          id?: string;
          media_id: string;
          public_object_claimed_at?: string | null;
          public_object_removed_at?: string | null;
          public_path: string;
          resolution?: string | null;
          resolved_at?: string | null;
          revision_id: string;
          status: string;
          updated_at?: string;
        };
        Update: {
          approval_attempt_id?: string;
          attempt_count?: number;
          content_hash?: string;
          created_at?: string;
          error_code?: string | null;
          id?: string;
          media_id?: string;
          public_object_claimed_at?: string | null;
          public_object_removed_at?: string | null;
          public_path?: string;
          resolution?: string | null;
          resolved_at?: string | null;
          revision_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_media_public_copy_attempts_approval_attempt_id_fkey";
            columns: ["approval_attempt_id"];
            isOneToOne: false;
            referencedRelation: "story_publication_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_media_public_copy_attempts_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "story_media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_media_public_copy_attempts_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_publication_attempts: {
        Row: {
          created_at: string;
          id: string;
          initiated_by: string;
          resolved_at: string | null;
          revision_id: string;
          status: Database["public"]["Enums"]["story_publication_attempt_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          initiated_by: string;
          resolved_at?: string | null;
          revision_id: string;
          status?: Database["public"]["Enums"]["story_publication_attempt_status"];
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          initiated_by?: string;
          resolved_at?: string | null;
          revision_id?: string;
          status?: Database["public"]["Enums"]["story_publication_attempt_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_publication_attempts_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_publication_consent_notes: {
        Row: {
          consent_id: string;
          created_at: string;
          created_by: string | null;
          id: string;
          internal_note: string;
        };
        ComputedFields: never;
        Insert: {
          consent_id: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note: string;
        };
        Update: {
          consent_id?: string;
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_publication_consent_notes_consent_id_fkey";
            columns: ["consent_id"];
            isOneToOne: false;
            referencedRelation: "story_publication_consents";
            referencedColumns: ["id"];
          },
        ];
      };
      story_publication_consents: {
        Row: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          confirmation_method: string;
          consent_status: string;
          contributor_id: string;
          created_at: string;
          editorial_assistance_confirmed_at: string | null;
          event_number: number;
          id: string;
          identifiable_people_state: Database["public"]["Enums"]["identifiable_people_state"];
          image_rights_confirmed_at: string | null;
          publication_confirmed_at: string;
          recorded_by: string | null;
          revision_id: string;
          story_id: string;
          terms_version: string;
        };
        ComputedFields: never;
        Insert: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          confirmation_method: string;
          consent_status?: string;
          contributor_id: string;
          created_at?: string;
          editorial_assistance_confirmed_at?: string | null;
          event_number: number;
          id?: string;
          identifiable_people_state?: Database["public"]["Enums"]["identifiable_people_state"];
          image_rights_confirmed_at?: string | null;
          publication_confirmed_at: string;
          recorded_by?: string | null;
          revision_id: string;
          story_id: string;
          terms_version: string;
        };
        Update: {
          attribution_type?: Database["public"]["Enums"]["attribution_type"];
          attribution_value?: string;
          confirmation_method?: string;
          consent_status?: string;
          contributor_id?: string;
          created_at?: string;
          editorial_assistance_confirmed_at?: string | null;
          event_number?: number;
          id?: string;
          identifiable_people_state?: Database["public"]["Enums"]["identifiable_people_state"];
          image_rights_confirmed_at?: string | null;
          publication_confirmed_at?: string;
          recorded_by?: string | null;
          revision_id?: string;
          story_id?: string;
          terms_version?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_publication_consents_contributor_id_fkey";
            columns: ["contributor_id"];
            isOneToOne: false;
            referencedRelation: "contributors";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_publication_consents_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: true;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_publication_consents_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_publication_state_actions: {
        Row: {
          action_type: string;
          actor_id: string | null;
          created_at: string;
          id: string;
          note: string | null;
          reason: string | null;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          action_type: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          reason?: string | null;
          story_id: string;
        };
        Update: {
          action_type?: string;
          actor_id?: string | null;
          created_at?: string;
          id?: string;
          note?: string | null;
          reason?: string | null;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_publication_state_actions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_report_notes: {
        Row: {
          created_at: string;
          created_by: string | null;
          id: string;
          internal_note: string;
          report_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note: string;
          report_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          id?: string;
          internal_note?: string;
          report_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_report_notes_report_id_fkey";
            columns: ["report_id"];
            isOneToOne: false;
            referencedRelation: "story_reports";
            referencedColumns: ["id"];
          },
        ];
      };
      story_reports: {
        Row: {
          category: string;
          created_at: string;
          details: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          published_revision_id: string;
          reporter_id: string | null;
          status: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          category: string;
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          published_revision_id: string;
          reporter_id?: string | null;
          status?: string;
          story_id: string;
        };
        Update: {
          category?: string;
          created_at?: string;
          details?: string | null;
          handled_at?: string | null;
          handled_by?: string | null;
          id?: string;
          published_revision_id?: string;
          reporter_id?: string | null;
          status?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_reports_published_revision_id_fkey";
            columns: ["published_revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_reports_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_editor_notes: {
        Row: {
          created_at: string;
          created_by: string | null;
          editor_note: string;
          id: string;
          revision_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          editor_note: string;
          id?: string;
          revision_id: string;
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          editor_note?: string;
          id?: string;
          revision_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_editor_notes_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_expenses: {
        Row: {
          amount_nzd_cents: number;
          category_id: string | null;
          custom_label: string | null;
          id: string;
          note: string | null;
          revision_id: string;
        };
        ComputedFields: never;
        Insert: {
          amount_nzd_cents: number;
          category_id?: string | null;
          custom_label?: string | null;
          id?: string;
          note?: string | null;
          revision_id: string;
        };
        Update: {
          amount_nzd_cents?: number;
          category_id?: string | null;
          custom_label?: string | null;
          id?: string;
          note?: string | null;
          revision_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_expenses_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "expense_categories";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_expenses_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_locations: {
        Row: {
          custom_destination_label: string | null;
          custom_region_label: string | null;
          destination_id: string | null;
          id: string;
          region_id: string | null;
          revision_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          custom_destination_label?: string | null;
          custom_region_label?: string | null;
          destination_id?: string | null;
          id?: string;
          region_id?: string | null;
          revision_id: string;
          sort_order?: number;
        };
        Update: {
          custom_destination_label?: string | null;
          custom_region_label?: string | null;
          destination_id?: string | null;
          id?: string;
          region_id?: string | null;
          revision_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_locations_destination_id_fkey";
            columns: ["destination_id"];
            isOneToOne: false;
            referencedRelation: "destinations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_locations_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_locations_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_media: {
        Row: {
          alt_text: string | null;
          caption: string | null;
          decorative: boolean;
          id: string;
          is_cover: boolean;
          media_id: string;
          revision_id: string;
          sort_order: number;
        };
        ComputedFields: never;
        Insert: {
          alt_text?: string | null;
          caption?: string | null;
          decorative?: boolean;
          id?: string;
          is_cover?: boolean;
          media_id: string;
          revision_id: string;
          sort_order?: number;
        };
        Update: {
          alt_text?: string | null;
          caption?: string | null;
          decorative?: boolean;
          id?: string;
          is_cover?: boolean;
          media_id?: string;
          revision_id?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_media_media_id_fkey";
            columns: ["media_id"];
            isOneToOne: false;
            referencedRelation: "story_media";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_media_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_tags: {
        Row: {
          custom_label: string | null;
          id: string;
          revision_id: string;
          tag_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          custom_label?: string | null;
          id?: string;
          revision_id: string;
          tag_id?: string | null;
        };
        Update: {
          custom_label?: string | null;
          id?: string;
          revision_id?: string;
          tag_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_tags_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_tags_tag_id_fkey";
            columns: ["tag_id"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revision_work_types: {
        Row: {
          custom_label: string | null;
          id: string;
          revision_id: string;
          work_type_id: string | null;
        };
        ComputedFields: never;
        Insert: {
          custom_label?: string | null;
          id?: string;
          revision_id: string;
          work_type_id?: string | null;
        };
        Update: {
          custom_label?: string | null;
          id?: string;
          revision_id?: string;
          work_type_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "story_revision_work_types_revision_id_fkey";
            columns: ["revision_id"];
            isOneToOne: false;
            referencedRelation: "story_revisions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "story_revision_work_types_work_type_id_fkey";
            columns: ["work_type_id"];
            isOneToOne: false;
            referencedRelation: "work_types";
            referencedColumns: ["id"];
          },
        ];
      };
      story_revisions: {
        Row: {
          approved_at: string | null;
          auto_published: boolean;
          content_json: NonNullable<Json>;
          contributor_note: string | null;
          created_at: string;
          created_by: string | null;
          currency: string;
          excerpt: string | null;
          id: string;
          post_publication_reviewed_at: string | null;
          post_publication_reviewed_by: string | null;
          revision_number: number;
          revision_status: Database["public"]["Enums"]["story_revision_status"];
          search_vector: unknown;
          story_id: string;
          title: string;
          total_expense_nzd_cents: number | null;
          trip_end_date: string | null;
          trip_start_date: string | null;
          trip_year: number | null;
          updated_at: string;
          updated_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          approved_at?: string | null;
          auto_published?: boolean;
          content_json?: NonNullable<Json>;
          contributor_note?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency: string;
          excerpt?: string | null;
          id?: string;
          post_publication_reviewed_at?: string | null;
          post_publication_reviewed_by?: string | null;
          revision_number: number;
          revision_status?: Database["public"]["Enums"]["story_revision_status"];
          search_vector?: never;
          story_id: string;
          title: string;
          total_expense_nzd_cents?: number | null;
          trip_end_date?: string | null;
          trip_start_date?: string | null;
          trip_year?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          approved_at?: string | null;
          auto_published?: boolean;
          content_json?: NonNullable<Json>;
          contributor_note?: string | null;
          created_at?: string;
          created_by?: string | null;
          currency?: string;
          excerpt?: string | null;
          id?: string;
          post_publication_reviewed_at?: string | null;
          post_publication_reviewed_by?: string | null;
          revision_number?: number;
          revision_status?: Database["public"]["Enums"]["story_revision_status"];
          search_vector?: never;
          story_id?: string;
          title?: string;
          total_expense_nzd_cents?: number | null;
          trip_end_date?: string | null;
          trip_start_date?: string | null;
          trip_year?: number | null;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "story_revisions_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_takedown_requests: {
        Row: {
          contributor_note: string | null;
          decided_at: string | null;
          decided_by: string | null;
          decision_note: string | null;
          id: string;
          requested_at: string;
          requested_by: string | null;
          status: string;
          story_id: string;
        };
        ComputedFields: never;
        Insert: {
          contributor_note?: string | null;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          id?: string;
          requested_at?: string;
          requested_by?: string | null;
          status?: string;
          story_id: string;
        };
        Update: {
          contributor_note?: string | null;
          decided_at?: string | null;
          decided_by?: string | null;
          decision_note?: string | null;
          id?: string;
          requested_at?: string;
          requested_by?: string | null;
          status?: string;
          story_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "story_takedown_requests_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      story_view_days: {
        Row: {
          story_id: string;
          view_date: string;
          views: number;
        };
        ComputedFields: never;
        Insert: {
          story_id: string;
          view_date: string;
          views?: number;
        };
        Update: {
          story_id?: string;
          view_date?: string;
          views?: number;
        };
        Relationships: [
          {
            foreignKeyName: "story_view_days_story_id_fkey";
            columns: ["story_id"];
            isOneToOne: false;
            referencedRelation: "stories";
            referencedColumns: ["id"];
          },
        ];
      };
      tags: {
        Row: {
          active: boolean;
          country_id: string;
          created_at: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          country_id?: string;
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          country_id?: string;
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tags_country_id_fkey";
            columns: ["country_id"];
            isOneToOne: false;
            referencedRelation: "countries";
            referencedColumns: ["id"];
          },
        ];
      };
      user_plans: {
        Row: {
          created_at: string;
          granted_by: string | null;
          plan: Database["public"]["Enums"]["user_plan"];
          pro_until: string | null;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          granted_by?: string | null;
          plan?: Database["public"]["Enums"]["user_plan"];
          pro_until?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          granted_by?: string | null;
          plan?: Database["public"]["Enums"]["user_plan"];
          pro_until?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          created_at: string;
          role: Database["public"]["Enums"]["app_role"];
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          role?: Database["public"]["Enums"]["app_role"];
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      usernames: {
        Row: {
          created_at: string;
          updated_at: string;
          user_id: string;
          username: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          updated_at?: string;
          user_id: string;
          username: string;
        };
        Update: {
          created_at?: string;
          updated_at?: string;
          user_id?: string;
          username?: string;
        };
        Relationships: [];
      };
      work_types: {
        Row: {
          active: boolean;
          created_at: string;
          id: string;
          name: string;
          slug: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          active?: boolean;
          created_at?: string;
          id?: string;
          name: string;
          slug: string;
          updated_at?: string;
        };
        Update: {
          active?: boolean;
          created_at?: string;
          id?: string;
          name?: string;
          slug?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      _abandon_publication_attempt: {
        Args: { p_attempt_id: string };
        Returns: undefined;
      };
      _apply_consent_withdrawal: {
        Args: { p_actor: string; p_story_id: string };
        Returns: undefined;
      };
      _authorize_revision_edit: {
        Args: { p_revision_id: string };
        Returns: string;
      };
      _can_access_story_media: {
        Args: { p_media_id: string };
        Returns: boolean;
      };
      _can_write_reserved_media_path: {
        Args: { p_object_name: string };
        Returns: boolean;
      };
      _content_json_text_length: { Args: { p_content: Json }; Returns: number };
      _default_tag_country_id: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      _free_images_per_revision: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      _free_story_limit: { Args: Record<PropertyKey, never>; Returns: number };
      _generate_story_slug: { Args: { p_title: string }; Returns: string };
      _has_active_drive_connection: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      _image_limit_for_story: { Args: { p_story_id: string }; Returns: number };
      _is_revision_submitter: {
        Args: { p_revision_id: string };
        Returns: boolean;
      };
      _is_self_submitted_story_owner: {
        Args: { p_story_id: string };
        Returns: boolean;
      };
      _is_staff: { Args: { p_user_id: string }; Returns: boolean };
      _is_story_owner: { Args: { p_story_id: string }; Returns: boolean };
      _latest_valid_consent_for_revision: {
        Args: { p_revision_id: string; p_story_id: string };
        Returns: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          confirmation_method: string;
          consent_status: string;
          contributor_id: string;
          created_at: string;
          editorial_assistance_confirmed_at: string | null;
          event_number: number;
          id: string;
          identifiable_people_state: Database["public"]["Enums"]["identifiable_people_state"];
          image_rights_confirmed_at: string | null;
          publication_confirmed_at: string;
          recorded_by: string | null;
          revision_id: string;
          story_id: string;
          terms_version: string;
        };
        SetofOptions: {
          from: "*";
          to: "story_publication_consents";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      _move_revision_tags_to_country: {
        Args: { p_country_id: string; p_revision_id: string };
        Returns: undefined;
      };
      _my_drive_move_candidates: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          media_id: string;
          story_id: string;
        }[];
      };
      _notification_recipient_for_story: {
        Args: { p_story_id: string };
        Returns: string;
      };
      _public_copy_is_removable: {
        Args: {
          p_copy: Omit<
            Database["public"]["Tables"]["story_media_public_copy_attempts"]["Row"],
            Database["public"]["Tables"]["story_media_public_copy_attempts"]["ComputedFields"]
          >;
        };
        Returns: boolean;
      };
      _purge_story_revision: {
        Args: { p_revision_id: string };
        Returns: undefined;
      };
      _require_processed_media: {
        Args: { p_revision_id: string };
        Returns: undefined;
      };
      _revision_is_editable: {
        Args: { p_revision_id: string };
        Returns: boolean;
      };
      _set_contributor_linked_user: {
        Args: {
          p_contributor_id: string;
          p_new_linked_user_id: string;
          p_operation: string;
        };
        Returns: undefined;
      };
      _story_is_publicly_visible: {
        Args: { p_story_id: string };
        Returns: boolean;
      };
      _story_media_original_is_due: {
        Args: {
          p_created_at: string;
          p_processing_state: Database["public"]["Enums"]["story_media_processing_state"];
        };
        Returns: boolean;
      };
      _terminalize_active_revision: {
        Args: { p_story_id: string };
        Returns: undefined;
      };
      _touch_my_drive_move_run: {
        Args: { p_run_id: string };
        Returns: undefined;
      };
      admin_set_user_plan: {
        Args: {
          p_plan: Database["public"]["Enums"]["user_plan"];
          p_pro_until?: string;
          p_target_user_id: string;
        };
        Returns: undefined;
      };
      admin_set_user_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"];
          p_target_user_id: string;
        };
        Returns: undefined;
      };
      archive_story: {
        Args: {
          p_expected_version: number;
          p_note?: string;
          p_reason: string;
          p_story_id: string;
        };
        Returns: undefined;
      };
      authorize_drive_media_finalize: {
        Args: { p_media_id: string };
        Returns: undefined;
      };
      authorize_drive_media_finalize_v2: {
        Args: { p_media_id: string };
        Returns: string;
      };
      authorize_heic_transcode: {
        Args: { p_media_id: string };
        Returns: {
          staging_path: string;
          story_id: string;
        }[];
      };
      authorize_story_media_preview: {
        Args: { p_media_id: string };
        Returns: undefined;
      };
      begin_drive_media_upload: {
        Args: { p_revision_id: string; p_source_mime_type: string };
        Returns: {
          media_id: string;
        }[];
      };
      begin_drive_move_run: {
        Args: Record<PropertyKey, never>;
        Returns: {
          run_id: string;
          total: number;
        }[];
      };
      begin_story_media_copy_attempt: {
        Args: { p_approval_attempt_id: string; p_media_id: string };
        Returns: {
          content_hash: string;
          public_path: string;
        }[];
      };
      begin_story_media_upload: {
        Args: { p_revision_id: string; p_source_mime_type: string };
        Returns: {
          media_id: string;
          reserved_path: string;
        }[];
      };
      begin_story_publication_attempt: {
        Args: { p_revision_id: string };
        Returns: string;
      };
      can_view_moderation_report: {
        Args: { p_report_id: string };
        Returns: {
          report_id: string;
        }[];
      };
      can_view_moderation_review: {
        Args: { p_revision_id: string };
        Returns: {
          revision_id: string;
        }[];
      };
      can_view_user_account: {
        Args: { p_user_id: string };
        Returns: {
          user_id: string;
        }[];
      };
      cancel_pending_story_media_upload: {
        Args: { p_media_id: string };
        Returns: undefined;
      };
      cancel_story_takedown_request: {
        Args: { p_request_id: string };
        Returns: undefined;
      };
      check_rate_limit: {
        Args: {
          p_key_hash: string;
          p_limit: number;
          p_scope: string;
          p_window_seconds: number;
        };
        Returns: {
          allowed: boolean;
          retry_after_seconds: number;
        }[];
      };
      claim_next_drive_move: {
        Args: { p_run_id: string };
        Returns: {
          error_code: string;
          job_id: string;
          job_status: string;
          media_id: string;
          processed_file_size_bytes: number;
          processed_mime_type: string;
          sha256: string;
          stale_drive_file_ids: string[];
          story_id: string;
          story_title: string;
        }[];
      };
      contributor_public_facts: {
        Args: { p_contributor_id: string; p_country_id?: string };
        Returns: {
          published_story_count: number;
          regions: Json;
          tags: string[];
          trip_years: number[];
        }[];
      };
      count_my_unread_notifications: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      create_affirmation_link: {
        Args: { p_label?: string };
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          token: string;
        }[];
      };
      create_editorial_import_draft: {
        Args: {
          p_assigned_editor_id?: string;
          p_content_json?: Json;
          p_contributor_id: string;
          p_contributor_note?: string;
          p_country_slug?: string;
          p_excerpt?: string;
          p_title: string;
          p_total_expense_nzd_cents?: number;
          p_trip_end_date?: string;
          p_trip_start_date?: string;
          p_trip_year?: number;
        };
        Returns: {
          revision_id: string;
          story_id: string;
        }[];
      };
      create_next_draft_revision: {
        Args: { p_story_id: string };
        Returns: string;
      };
      create_self_service_draft: {
        Args: {
          p_content_json?: Json;
          p_contributor_note?: string;
          p_country_slug?: string;
          p_excerpt?: string;
          p_title: string;
          p_total_expense_nzd_cents?: number;
          p_trip_end_date?: string;
          p_trip_start_date?: string;
          p_trip_year?: number;
        };
        Returns: {
          revision_id: string;
          story_id: string;
        }[];
      };
      create_story_report: {
        Args: { p_category: string; p_details?: string; p_story_id: string };
        Returns: string;
      };
      current_consent_state: {
        Args: { p_story_id: string };
        Returns: Database["public"]["CompositeTypes"]["consent_state"];
        SetofOptions: {
          from: "*";
          to: "consent_state";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      current_terms_version: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      decide_story_takedown: {
        Args: { p_approve: boolean; p_note?: string; p_request_id: string };
        Returns: undefined;
      };
      decline_editorial_publication: {
        Args: { p_note: string; p_story_id: string };
        Returns: undefined;
      };
      delete_draft_story: {
        Args: { p_expected_version: number; p_story_id: string };
        Returns: undefined;
      };
      detach_story_media: {
        Args: {
          p_expected_version: number;
          p_media_id: string;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      discard_draft_revision: {
        Args: { p_expected_version: number; p_story_id: string };
        Returns: undefined;
      };
      effective_plan: {
        Args: { p_user_id: string };
        Returns: Database["public"]["Enums"]["user_plan"];
      };
      finalize_drive_media_upload: {
        Args: {
          p_drive_folder_id: string;
          p_drive_processed_file_id: string;
          p_expected_version: number;
          p_media_id: string;
          p_processed_file_size_bytes: number;
          p_processed_height: number;
          p_processed_mime_type: string;
          p_processed_width: number;
          p_sha256: string;
          p_source_file_size_bytes: number;
          p_source_height: number;
          p_source_mime_type: string;
          p_source_width: number;
        };
        Returns: undefined;
      };
      finalize_story_media_upload: {
        Args: { p_expected_version: number; p_media_id: string };
        Returns: undefined;
      };
      finalize_story_publication: {
        Args: {
          p_approval_attempt_id: string;
          p_editor_note?: string;
          p_revision_id: string;
          p_user_facing_reason?: string;
        };
        Returns: undefined;
      };
      finish_drive_move_run: {
        Args: { p_run_id: string };
        Returns: {
          story_id: string;
        }[];
      };
      get_affirmation_link_for_writing: {
        Args: { p_token: string };
        Returns: {
          label: string;
          recipient_name: string;
        }[];
      };
      get_consent_terms_version: {
        Args: { p_revision_id: string };
        Returns: string;
      };
      get_content_readiness_queue: {
        Args: {
          p_lifecycle_status?: string;
          p_limit?: number;
          p_offset?: number;
          p_source_kind?: string;
        };
        Returns: {
          alt_text_complete: boolean;
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          body_present: boolean;
          contributor_display_name: string;
          contributor_id: string;
          contributor_linked: boolean;
          cover_selected: boolean;
          editorial_review_complete: boolean;
          excerpt_present: boolean;
          identifiable_people_resolved: boolean;
          image_rights_confirmed: boolean;
          images_uploaded: boolean;
          last_moderation_reason: string;
          last_verified_at: string;
          last_verified_desktop: boolean;
          last_verified_mobile: boolean;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          publication_consent_complete: boolean;
          region_selected: boolean;
          slug: string;
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          story_id: string;
          tags_selected: boolean;
          title: string;
          total_count: number;
          trip_date_or_year_present: boolean;
          updated_at: string;
          work_types_selected: boolean;
        }[];
      };
      get_drive_card_for_proxy: {
        Args: { p_media_id: string; p_width: number };
        Returns: {
          card_drive_file_id: string;
          card_file_size_bytes: number;
          card_sha256: string;
          drive_processed_file_id: string;
          is_published: boolean;
          media_id: string;
          owner_user_id: string;
          processed_mime_type: string;
          story_id: string;
        }[];
      };
      get_drive_full_copy_for_owner: {
        Args: { p_media_id: string };
        Returns: {
          drive_full_file_id: string;
          full_mime_type: string;
          owner_user_id: string;
        }[];
      };
      get_drive_media_for_proxy: {
        Args: { p_media_id: string };
        Returns: {
          drive_processed_file_id: string;
          is_published: boolean;
          media_id: string;
          owner_user_id: string;
          processed_mime_type: string;
        }[];
      };
      get_drive_move_cleanup_target: {
        Args: { p_job_id: string };
        Returns: {
          media_id: string;
          old_private_storage_path: string;
          old_processed_private_storage_path: string;
          old_public_storage_path: string;
          story_id: string;
        }[];
      };
      get_expense_aggregates: {
        Args: { p_country_slug?: string };
        Returns: {
          by_category: Json;
          by_region: Json;
          overall: Json;
          per_month: Json;
        }[];
      };
      get_media_private_path_for_preview: {
        Args: { p_media_id: string };
        Returns: string;
      };
      get_moderation_queue: {
        Args: {
          p_consent_method?: string;
          p_date_from?: string;
          p_date_to?: string;
          p_limit?: number;
          p_offset?: number;
          p_region_id?: string;
          p_source_kind?: string;
          p_status?: string;
          p_work_type_id?: string;
        };
        Returns: {
          consent_method: string;
          content_text_length: number;
          contributor_display_name: string;
          contributor_public_slug: string;
          decided_at: string;
          decision: string;
          image_count: number;
          is_replacement: boolean;
          location_count: number;
          open_report_count: number;
          revision_id: string;
          revision_number: number;
          slug: string;
          source_kind: string;
          story_id: string;
          submission_kind: string;
          submitted_at: string;
          tag_count: number;
          title: string;
          total_count: number;
        }[];
      };
      get_moderation_queue_cards: {
        Args: { p_revision_ids: string[] };
        Returns: {
          country_slug: string;
          cover_media_id: string;
          currency: string;
          revision_id: string;
        }[];
      };
      get_my_drive_connection_status: {
        Args: Record<PropertyKey, never>;
        Returns: {
          connected: boolean;
          connected_at: string;
          google_account_email: string;
        }[];
      };
      get_my_drive_move_summary: {
        Args: Record<PropertyKey, never>;
        Returns: {
          cleanup_pending_count: number;
          movable_count: number;
          run_in_progress: boolean;
        }[];
      };
      get_my_journey: {
        Args: Record<PropertyKey, never>;
        Returns: {
          country_slug: string;
          id: string;
          is_new_zealand: boolean;
          journey_label: string;
          journey_latitude: number;
          journey_longitude: number;
          lifecycle_status: string;
          parent_story_id: string;
          pinnable: boolean;
          slug: string;
          title: string;
          trip_start_date: string;
        }[];
      };
      get_my_plan: {
        Args: Record<PropertyKey, never>;
        Returns: {
          images_per_story_limit: number;
          is_staff: boolean;
          plan: Database["public"]["Enums"]["user_plan"];
          pro_until: string;
          stories_owned: number;
          story_limit: number;
        }[];
      };
      get_my_story_folders: {
        Args: Record<PropertyKey, never>;
        Returns: {
          id: string;
          lifecycle_status: string;
          linkable: boolean;
          parent_story_id: string;
          slug: string;
          title: string;
        }[];
      };
      get_my_story_stats: {
        Args: { p_days?: number };
        Returns: {
          daily: Json;
          recent_views: number;
          story_id: string;
          total_views: number;
        }[];
      };
      get_my_story_view_total: {
        Args: Record<PropertyKey, never>;
        Returns: number;
      };
      get_my_story_with_draft: {
        Args: { p_story_id: string };
        Returns: {
          assigned_editor_id: string;
          content_json: Json;
          contributor_note: string;
          currency: string;
          excerpt: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          revision_id: string;
          revision_number: number;
          revision_status: Database["public"]["Enums"]["story_revision_status"];
          slug: string;
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          story_id: string;
          title: string;
          total_expense_nzd_cents: number;
          trip_end_date: string;
          trip_start_date: string;
          trip_year: number;
          version: number;
          visibility: Database["public"]["Enums"]["story_visibility"];
        }[];
      };
      get_my_takedown_request: {
        Args: { p_story_id: string };
        Returns: {
          decided_at: string;
          decision_note: string;
          request_id: string;
          requested_at: string;
          status: string;
        }[];
      };
      get_operational_metrics: {
        Args: Record<PropertyKey, never>;
        Returns: {
          awaiting_contributor_approval_count: number;
          awaiting_moderation_count: number;
          draft_imports_count: number;
          images_missing_alt_text_count: number;
          missing_consent_count: number;
          open_reports_count: number;
          published_count: number;
        }[];
      };
      get_pro_contributor_ids: {
        Args: { p_contributor_ids: string[] };
        Returns: {
          contributor_id: string;
        }[];
      };
      get_public_contributor: {
        Args: { p_country_slug?: string; p_slug: string };
        Returns: {
          avatar_emoji: string;
          bio: string;
          contributor_id: string;
          display_name: string;
          home_country_code: string;
          public_slug: string;
          published_story_count: number;
          regions: Json;
          tags: string[];
          trip_years: number[];
        }[];
      };
      get_published_contributor_journey: {
        Args: { p_contributor_id: string; p_country_slug?: string };
        Returns: {
          excerpt: string;
          journey_label: string;
          journey_latitude: number;
          journey_longitude: number;
          parent_story_id: string;
          slug: string;
          story_id: string;
          title: string;
          trip_start_date: string;
        }[];
      };
      get_published_revision_snapshot: {
        Args: { p_story_id: string };
        Returns: {
          content_json: Json;
          excerpt: string;
          revision_id: string;
          title: string;
          total_expense_nzd_cents: number;
          trip_end_date: string;
          trip_start_date: string;
          trip_year: number;
        }[];
      };
      get_published_story: {
        Args: { p_country_slug?: string; p_slug: string };
        Returns: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          content_json: Json;
          contributor_avatar_emoji: string;
          contributor_slug: string;
          country_slug: string;
          currency: string;
          excerpt: string;
          expenses: Json;
          published_at: string;
          regions: Json;
          slug: string;
          story_id: string;
          tags: Json;
          title: string;
          total_expense_nzd_cents: number;
          trip_end_date: string;
          trip_start_date: string;
          trip_year: number;
          work_types: Json;
        }[];
      };
      get_published_story_family: {
        Args: { p_story_id: string };
        Returns: {
          parent: Json;
          sub_stories: Json;
        }[];
      };
      get_published_story_media: {
        Args: { p_story_id: string };
        Returns: {
          alt_text: string;
          caption: string;
          decorative: boolean;
          is_cover: boolean;
          media_id: string;
          public_url: string;
          sort_order: number;
          storage_backend: string;
        }[];
      };
      get_report_notes: {
        Args: { p_report_id: string };
        Returns: {
          created_at: string;
          created_by: string | null;
          id: string;
          internal_note: string;
          report_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "story_report_notes";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      get_revision_publication_context: {
        Args: { p_revision_id: string };
        Returns: Json;
      };
      get_revision_selections: {
        Args: { p_revision_id: string };
        Returns: {
          expenses: Json;
          locations: Json;
          tags: Json;
          work_types: Json;
        }[];
      };
      get_story_country: { Args: { p_story_id: string }; Returns: string };
      get_story_drive_folder: {
        Args: { p_story_id: string };
        Returns: {
          drive_folder_id: string;
          folder_name: string;
        }[];
      };
      get_story_drive_sync_state: {
        Args: { p_story_id: string };
        Returns: {
          has_drive_media: boolean;
          has_folder: boolean;
        }[];
      };
      get_story_editorial_history: {
        Args: { p_story_id: string };
        Returns: {
          action_type: string;
          created_at: string;
          editor_id: string;
          id: string;
          revision_id: string;
          summary: string;
        }[];
      };
      get_story_for_editor: {
        Args: { p_story_id: string };
        Returns: {
          editor_note: string;
          editor_note_created_at: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          revision_id: string;
          revision_number: number;
          revision_status: Database["public"]["Enums"]["story_revision_status"];
          slug: string;
          story_id: string;
          title: string;
          version: number;
        }[];
      };
      get_story_for_moderator: {
        Args: { p_revision_id: string };
        Returns: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          confirmation_method: string;
          consent_recorded_at: string;
          consent_valid: boolean;
          content_json: Json;
          contributor_display_name: string;
          contributor_note: string;
          contributor_public_slug: string;
          excerpt: string;
          identifiable_people_state: Database["public"]["Enums"]["identifiable_people_state"];
          image_rights_confirmed_at: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          media: Json;
          media_processed: boolean;
          region_names: string[];
          revision_id: string;
          revision_number: number;
          revision_status: Database["public"]["Enums"]["story_revision_status"];
          revision_updated_at: string;
          slug: string;
          source_kind: string;
          story_id: string;
          story_version: number;
          submitted_at: string;
          tag_names: string[];
          title: string;
          total_expense_nzd_cents: number;
          trip_end_date: string;
          trip_start_date: string;
          trip_year: number;
        }[];
      };
      get_story_media_upload_mode: {
        Args: { p_revision_id: string };
        Returns: string;
      };
      get_story_moderation_history: {
        Args: { p_story_id: string };
        Returns: {
          action_id: string;
          created_at: string;
          internal_note: string;
          moderator_id: string;
          new_status: Database["public"]["Enums"]["story_revision_status"];
          previous_status: Database["public"]["Enums"]["story_revision_status"];
          revision_id: string;
          user_facing_reason: string;
        }[];
      };
      get_story_preview: {
        Args: { p_story_id: string };
        Returns: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          content_json: Json;
          currency: string;
          excerpt: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          media: Json;
          revision_id: string;
          revision_status: Database["public"]["Enums"]["story_revision_status"];
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          story_id: string;
          title: string;
          total_expense_nzd_cents: number;
          trip_end_date: string;
          trip_start_date: string;
          trip_year: number;
          version: number;
          viewer_relationship: string;
        }[];
      };
      get_story_version_for_media: {
        Args: { p_media_id: string };
        Returns: number;
      };
      get_user_account_detail: {
        Args: { p_user_id: string };
        Returns: {
          avatar_emoji: string;
          contributor_display_name: string;
          contributor_id: string;
          contributor_public_status: Database["public"]["Enums"]["contributor_status"];
          created_at: string;
          display_name: string;
          email: string;
          email_confirmed_at: string;
          home_country_code: string;
          last_sign_in_at: string;
          public_profile_enabled: boolean;
          public_slug: string;
          recent_activity: Json;
          role: Database["public"]["Enums"]["app_role"];
          role_updated_at: string;
          stories_assigned_as_editor: number;
          stories_owned: number;
          stories_published: number;
          user_id: string;
        }[];
      };
      has_role: {
        Args: {
          p_role: Database["public"]["Enums"]["app_role"];
          p_user_id: string;
        };
        Returns: boolean;
      };
      keep_revision_private: {
        Args: { p_expected_version: number; p_revision_id: string };
        Returns: undefined;
      };
      link_contributor_to_user: {
        Args: { p_contributor_id: string; p_note?: string; p_user_id: string };
        Returns: undefined;
      };
      list_assigned_editorial_stories: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contributor_id: string;
          created_at: string;
          id: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          slug: string;
          updated_at: string;
          version: number;
        }[];
      };
      list_bug_reports_with_passcode: {
        Args: { p_passcode: string };
        Returns: Json;
      };
      list_editorial_queue: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_search?: string;
          p_status?: string;
        };
        Returns: {
          assigned_editor_id: string;
          contributor_id: string;
          created_at: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          slug: string;
          story_id: string;
          title: string;
          total_count: number;
          updated_at: string;
          version: number;
        }[];
      };
      list_my_affirmation_links: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          id: string;
          is_active: boolean;
          label: string;
          note_count: number;
          token: string;
        }[];
      };
      list_my_affirmation_notes: {
        Args: { p_limit?: number };
        Returns: {
          author_name: string;
          body: string;
          created_at: string;
          id: string;
          link_id: string;
          link_label: string;
        }[];
      };
      list_my_drive_move_cleanup_due: {
        Args: Record<PropertyKey, never>;
        Returns: {
          job_id: string;
        }[];
      };
      list_my_notifications: {
        Args: { p_limit?: number };
        Returns: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          read_at: string;
          reason: string;
          revision_id: string;
          story_id: string;
          story_slug: string;
          story_title: string;
        }[];
      };
      list_my_notifications_page: {
        Args: {
          p_cursor_created_at?: string;
          p_cursor_id?: string;
          p_limit?: number;
        };
        Returns: {
          created_at: string;
          id: string;
          kind: Database["public"]["Enums"]["notification_kind"];
          read_at: string;
          reason: string;
          revision_id: string;
          story_id: string;
          story_slug: string;
          story_title: string;
        }[];
      };
      list_my_photos: {
        Args: Record<PropertyKey, never>;
        Returns: {
          alt_text: string;
          caption: string;
          has_full_copy: boolean;
          in_current_version: boolean;
          lifecycle_status: string;
          media_id: string;
          processed_file_size_bytes: number;
          processed_height: number;
          processed_mime_type: string;
          processed_width: number;
          storage_backend: string;
          story_id: string;
          story_title: string;
          story_updated_at: string;
          uploaded_at: string;
        }[];
      };
      list_my_reports: {
        Args: Record<PropertyKey, never>;
        Returns: {
          category: string;
          created_at: string;
          details: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          published_revision_id: string;
          reporter_id: string | null;
          status: string;
          story_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "story_reports";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      list_my_stories: {
        Args: Record<PropertyKey, never>;
        Returns: {
          archived_at: string;
          country_slug: string;
          cover_alt_text: string;
          cover_media_id: string;
          created_at: string;
          current_draft_revision_id: string;
          draft_revision_status: Database["public"]["Enums"]["story_revision_status"];
          excerpt: string;
          id: string;
          lifecycle_status: Database["public"]["Enums"]["story_lifecycle_status"];
          media_ids: string[];
          published_at: string;
          published_revision_id: string;
          regions: Json;
          revision_count: number;
          slug: string;
          source_kind: Database["public"]["Enums"]["story_source_kind"];
          submitted_at: string;
          tags: Json;
          title: string;
          trip_end_date: string;
          trip_start_date: string;
          updated_at: string;
          version: number;
          visibility: Database["public"]["Enums"]["story_visibility"];
        }[];
      };
      list_my_story_drive_folder_names: {
        Args: { p_exclude_story_id?: string };
        Returns: {
          folder_name: string;
          story_id: string;
        }[];
      };
      list_my_takedown_requests: {
        Args: Record<PropertyKey, never>;
        Returns: {
          decided_at: string;
          decision_note: string;
          request_id: string;
          requested_at: string;
          status: string;
          story_id: string;
        }[];
      };
      list_public_contributors: {
        Args: {
          p_country_slug?: string;
          p_cursor_display_name?: string;
          p_cursor_id?: string;
          p_limit?: number;
        };
        Returns: {
          avatar_emoji: string;
          bio: string;
          contributor_id: string;
          display_name: string;
          home_country_code: string;
          public_slug: string;
          published_story_count: number;
          regions: Json;
          tags: string[];
          trip_years: number[];
        }[];
      };
      list_published_awaiting_review: {
        Args: Record<PropertyKey, never>;
        Returns: {
          contributor_name: string;
          is_update: boolean;
          published_at: string;
          revision_id: string;
          slug: string;
          story_id: string;
          story_version: number;
          title: string;
        }[];
      };
      list_published_stories: {
        Args: {
          p_contributor_id?: string;
          p_cost_band?: string;
          p_country_slug?: string;
          p_cursor_id?: string;
          p_cursor_published_at?: string;
          p_destination_id?: string;
          p_exclude_story_id?: string;
          p_has_reported_expense?: boolean;
          p_limit?: number;
          p_region_id?: string;
          p_search?: string;
          p_tag_id?: string;
          p_trip_year?: number;
          p_work_type_id?: string;
        };
        Returns: {
          attribution_type: Database["public"]["Enums"]["attribution_type"];
          attribution_value: string;
          contributor_avatar_emoji: string;
          contributor_slug: string;
          cover_image_path: string;
          cover_media_id: string;
          cover_storage_backend: string;
          excerpt: string;
          published_at: string;
          regions: Json;
          slug: string;
          story_id: string;
          tags: Json;
          title: string;
          total_expense_nzd_cents: number;
          trip_start_date: string;
          trip_year: number;
          work_types: Json;
        }[];
      };
      list_reports_for_staff: {
        Args: {
          p_category?: string;
          p_date_from?: string;
          p_date_to?: string;
          p_limit?: number;
          p_offset?: number;
          p_status?: string;
          p_story_id?: string;
        };
        Returns: {
          category: string;
          created_at: string;
          details: string | null;
          handled_at: string | null;
          handled_by: string | null;
          id: string;
          published_revision_id: string;
          reporter_id: string | null;
          status: string;
          story_id: string;
        }[];
        SetofOptions: {
          from: "*";
          to: "story_reports";
          isOneToOne: false;
          isSetofReturn: true;
        };
      };
      list_story_drive_full_copies_for_sync: {
        Args: { p_story_id: string };
        Returns: {
          drive_full_file_id: string;
          full_mime_type: string;
          media_id: string;
          sort_order: number;
        }[];
      };
      list_story_drive_media_for_sync: {
        Args: { p_story_id: string };
        Returns: {
          drive_processed_file_id: string;
          media_id: string;
          processed_mime_type: string;
          sort_order: number;
        }[];
      };
      list_story_media_originals_due_for_deletion: {
        Args: { p_limit?: number };
        Returns: {
          media_id: string;
          private_storage_path: string;
          processing_state: Database["public"]["Enums"]["story_media_processing_state"];
        }[];
      };
      list_story_takedown_requests: {
        Args: { p_limit?: number; p_offset?: number };
        Returns: {
          contributor_note: string;
          request_id: string;
          requested_at: string;
          requester_display_name: string;
          story_id: string;
          story_slug: string;
          story_title: string;
          story_version: number;
          total_count: number;
        }[];
      };
      list_user_accounts: {
        Args: {
          p_limit?: number;
          p_offset?: number;
          p_role?: string;
          p_search?: string;
        };
        Returns: {
          avatar_emoji: string;
          created_at: string;
          display_name: string;
          email: string;
          last_sign_in_at: string;
          role: Database["public"]["Enums"]["app_role"];
          total_count: number;
          user_id: string;
        }[];
      };
      log_editorial_action: {
        Args: {
          p_action_type: string;
          p_revision_id: string;
          p_story_id: string;
          p_summary: string;
        };
        Returns: undefined;
      };
      maintenance_cancel_abandoned_reservation: {
        Args: { p_media_id: string };
        Returns: undefined;
      };
      maintenance_claim_abandoned_public_copy: {
        Args: { p_copy_attempt_id: string };
        Returns: string;
      };
      maintenance_list_abandoned_public_copies: {
        Args: { p_limit: number };
        Returns: {
          copy_attempt_id: string;
          media_id: string;
          public_path: string;
        }[];
      };
      maintenance_record_public_copy_removed: {
        Args: { p_copy_attempt_id: string };
        Returns: undefined;
      };
      maintenance_resolve_orphaned_copy_attempt: {
        Args: { p_copy_attempt_id: string };
        Returns: undefined;
      };
      mark_editorial_draft_awaiting_approval: {
        Args: { p_story_id: string };
        Returns: undefined;
      };
      mark_my_notifications_read: {
        Args: { p_ids?: string[] };
        Returns: number;
      };
      mark_published_revision_reviewed: {
        Args: { p_revision_id: string };
        Returns: undefined;
      };
      mark_story_media_original_deleted: {
        Args: { p_media_id: string };
        Returns: undefined;
      };
      moderate_revision: {
        Args: {
          p_decision: string;
          p_editor_note?: string;
          p_expected_version: number;
          p_revision_id: string;
          p_user_facing_reason?: string;
        };
        Returns: undefined;
      };
      prune_rate_limits: {
        Args: { p_older_than_seconds?: number };
        Returns: number;
      };
      reassign_editorial_story: {
        Args: {
          p_editor_id: string;
          p_expected_version?: number;
          p_note?: string;
          p_story_id: string;
        };
        Returns: undefined;
      };
      record_drive_card_size: {
        Args: {
          p_drive_file_id: string;
          p_file_size_bytes: number;
          p_media_id: string;
          p_sha256: string;
          p_source_drive_file_id: string;
          p_width: number;
        };
        Returns: undefined;
      };
      record_drive_media_full_copy: {
        Args: {
          p_drive_full_file_id: string;
          p_drive_full_folder_id: string;
          p_full_file_size_bytes: number;
          p_full_height: number;
          p_full_mime_type: string;
          p_full_width: number;
          p_media_id: string;
        };
        Returns: undefined;
      };
      record_drive_move_copied: {
        Args: {
          p_drive_file_id: string;
          p_drive_folder_id: string;
          p_job_id: string;
        };
        Returns: undefined;
      };
      record_drive_move_failed: {
        Args: { p_error_code: string; p_job_id: string };
        Returns: undefined;
      };
      record_drive_move_old_deleted: {
        Args: { p_job_id: string };
        Returns: undefined;
      };
      record_heic_transcoded_original: {
        Args: { p_media_id: string; p_new_storage_path: string };
        Returns: undefined;
      };
      record_processed_story_media: {
        Args: {
          p_media_id: string;
          p_processed_file_size_bytes: number;
          p_processed_height: number;
          p_processed_mime_type: string;
          p_processed_private_storage_path: string;
          p_processed_width: number;
          p_sha256: string;
          p_source_height: number;
          p_source_mime_type: string;
          p_source_width: number;
        };
        Returns: undefined;
      };
      record_rate_limit_attempt: {
        Args: { p_key_hash: string; p_scope: string; p_window_seconds: number };
        Returns: undefined;
      };
      record_story_launch_verification: {
        Args: {
          p_desktop_checked: boolean;
          p_mobile_checked: boolean;
          p_note?: string;
          p_story_id: string;
        };
        Returns: string;
      };
      record_story_media_copy_failed: {
        Args: {
          p_approval_attempt_id: string;
          p_error_code: string;
          p_media_id: string;
        };
        Returns: undefined;
      };
      record_story_media_copy_verified: {
        Args: { p_approval_attempt_id: string; p_media_id: string };
        Returns: undefined;
      };
      record_story_media_processing_failed: {
        Args: {
          p_error_code?: string;
          p_failure_reason: string;
          p_media_id: string;
        };
        Returns: undefined;
      };
      record_story_view: { Args: { p_story_id: string }; Returns: undefined };
      reopen_submission_for_editing: {
        Args: { p_story_id: string };
        Returns: string;
      };
      reorder_story_media: {
        Args: {
          p_expected_version: number;
          p_media_order: string[];
          p_revision_id: string;
        };
        Returns: undefined;
      };
      request_editorial_changes: {
        Args: { p_note: string; p_story_id: string };
        Returns: undefined;
      };
      request_story_takedown: {
        Args: {
          p_expected_version: number;
          p_note?: string;
          p_story_id: string;
        };
        Returns: string;
      };
      resolve_report: {
        Args: {
          p_internal_note?: string;
          p_report_id: string;
          p_status: string;
        };
        Returns: undefined;
      };
      revoke_publication_consent: {
        Args: { p_expected_version: number; p_story_id: string };
        Returns: undefined;
      };
      save_revision_draft: {
        Args: {
          p_content_json?: Json;
          p_contributor_note?: string;
          p_excerpt?: string;
          p_expected_version: number;
          p_revision_id: string;
          p_title: string;
          p_total_expense_nzd_cents?: number;
          p_trip_end_date?: string;
          p_trip_start_date?: string;
          p_trip_year?: number;
        };
        Returns: number;
      };
      set_revision_expenses: {
        Args: {
          p_expected_version: number;
          p_expenses: Json;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      set_revision_locations: {
        Args: {
          p_expected_version: number;
          p_locations: Json;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      set_revision_tags: {
        Args: {
          p_expected_version: number;
          p_revision_id: string;
          p_tags: Json;
        };
        Returns: undefined;
      };
      set_revision_work_types: {
        Args: {
          p_expected_version: number;
          p_revision_id: string;
          p_work_types: Json;
        };
        Returns: undefined;
      };
      set_story_country: {
        Args: { p_country_slug: string; p_story_id: string };
        Returns: undefined;
      };
      set_story_cover_media: {
        Args: {
          p_expected_version: number;
          p_media_id: string;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      set_story_journey_place: {
        Args: {
          p_label: string;
          p_latitude: number;
          p_longitude: number;
          p_story_id: string;
        };
        Returns: undefined;
      };
      set_story_parent: {
        Args: { p_parent_id: string; p_story_id: string };
        Returns: undefined;
      };
      submit_affirmation_note: {
        Args: { p_author_name?: string; p_body: string; p_token: string };
        Returns: undefined;
      };
      submit_bug_report: {
        Args: {
          p_description: string;
          p_page_path?: string;
          p_user_agent?: string;
        };
        Returns: undefined;
      };
      submit_revision_with_consent: {
        Args: {
          p_confirmation_method: string;
          p_editorial_assistance_confirmed?: boolean;
          p_expected_terms_version: string;
          p_expected_version: number;
          p_identifiable_people_state?: Database["public"]["Enums"]["identifiable_people_state"];
          p_image_rights_confirmed?: boolean;
          p_publication_confirmed: boolean;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      switch_story_media_to_drive: {
        Args: { p_job_id: string; p_sha256: string };
        Returns: {
          had_public_copy: boolean;
        }[];
      };
      take_down_published_story: {
        Args: {
          p_expected_version: number;
          p_reason: string;
          p_story_id: string;
        };
        Returns: undefined;
      };
      unlink_contributor_from_user: {
        Args: { p_contributor_id: string; p_note?: string };
        Returns: undefined;
      };
      update_story_media_caption: {
        Args: {
          p_alt_text: string;
          p_caption: string;
          p_decorative: boolean;
          p_expected_version: number;
          p_media_id: string;
          p_revision_id: string;
        };
        Returns: undefined;
      };
      upsert_story_drive_folder: {
        Args: {
          p_drive_folder_id: string;
          p_folder_name: string;
          p_story_id: string;
        };
        Returns: undefined;
      };
      withdraw_unstarted_submission: {
        Args: { p_story_id: string };
        Returns: undefined;
      };
    };
    Enums: {
      app_role: "user" | "editor" | "moderator" | "admin";
      attribution_type:
        "real_name" | "display_name" | "pseudonym" | "anonymous";
      contributor_status: "private" | "public" | "archived";
      identifiable_people_state:
        "confirmed" | "not_applicable" | "pending" | "declined";
      notification_kind:
        | "story_submitted"
        | "story_published"
        | "story_rejected"
        | "story_changes_requested"
        | "story_needs_review";
      story_lifecycle_status:
        | "draft"
        | "private"
        | "awaiting_contributor_approval"
        | "pending_review"
        | "changes_requested"
        | "published"
        | "rejected"
        | "archived";
      story_media_processing_state:
        | "pending_upload"
        | "uploaded"
        | "processing"
        | "processed"
        | "failed"
        | "promotion_pending"
        | "promoted";
      story_publication_attempt_status: "active" | "finalized" | "abandoned";
      story_revision_status:
        | "draft"
        | "submitted"
        | "approved"
        | "rejected"
        | "changes_requested"
        | "withdrawn"
        | "superseded";
      story_source_kind: "self_submitted" | "editorial_import";
      story_visibility: "private" | "public";
      user_plan: "free" | "pro";
    };
    CompositeTypes: {
      consent_state: {
        consent_status: string | null;
        revision_id: string | null;
        event_number: number | null;
        publication_confirmed_at: string | null;
        attribution_type:
          Database["public"]["Enums"]["attribution_type"] | null;
        attribution_value: string | null;
      };
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<
  keyof Database,
  "public"
>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["user", "editor", "moderator", "admin"],
      attribution_type: ["real_name", "display_name", "pseudonym", "anonymous"],
      contributor_status: ["private", "public", "archived"],
      identifiable_people_state: [
        "confirmed",
        "not_applicable",
        "pending",
        "declined",
      ],
      notification_kind: [
        "story_submitted",
        "story_published",
        "story_rejected",
        "story_changes_requested",
        "story_needs_review",
      ],
      story_lifecycle_status: [
        "draft",
        "private",
        "awaiting_contributor_approval",
        "pending_review",
        "changes_requested",
        "published",
        "rejected",
        "archived",
      ],
      story_media_processing_state: [
        "pending_upload",
        "uploaded",
        "processing",
        "processed",
        "failed",
        "promotion_pending",
        "promoted",
      ],
      story_publication_attempt_status: ["active", "finalized", "abandoned"],
      story_revision_status: [
        "draft",
        "submitted",
        "approved",
        "rejected",
        "changes_requested",
        "withdrawn",
        "superseded",
      ],
      story_source_kind: ["self_submitted", "editorial_import"],
      story_visibility: ["private", "public"],
      user_plan: ["free", "pro"],
    },
  },
} as const;
