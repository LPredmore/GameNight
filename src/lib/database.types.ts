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
      family_groups: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          name: string
          timezone: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          timezone: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          timezone?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_groups_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      family_memberships: {
        Row: {
          family_id: string
          id: string
          invited_by: string | null
          is_admin: boolean
          joined_at: string
          member_type: string
          user_id: string
        }
        Insert: {
          family_id: string
          id?: string
          invited_by?: string | null
          is_admin?: boolean
          joined_at?: string
          member_type: string
          user_id: string
        }
        Update: {
          family_id?: string
          id?: string
          invited_by?: string | null
          is_admin?: boolean
          joined_at?: string
          member_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "family_memberships_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_memberships_invited_by_fkey"
            columns: ["invited_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "family_memberships_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          first_name: string
          id: string
          last_name: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string
          id: string
          last_name?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string
          id?: string
          last_name?: string
        }
        Relationships: []
      }
      gn_games: {
        Row: {
          created_at: string
          end_mode: string
          family_id: string | null
          id: string
          kind: string
          max_players: number
          min_players: number
          name: string
          play_format: string
          revision: number
          stock_key: string | null
          target: number | null
          win_direction: string
        }
        Insert: {
          created_at?: string
          end_mode: string
          family_id?: string | null
          id?: string
          kind?: string
          max_players?: number
          min_players?: number
          name: string
          play_format?: string
          revision?: number
          stock_key?: string | null
          target?: number | null
          win_direction: string
        }
        Update: {
          created_at?: string
          end_mode?: string
          family_id?: string | null
          id?: string
          kind?: string
          max_players?: number
          min_players?: number
          name?: string
          play_format?: string
          revision?: number
          stock_key?: string | null
          target?: number | null
          win_direction?: string
        }
        Relationships: [
          {
            foreignKeyName: "gn_games_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      gn_players: {
        Row: {
          archived: boolean
          created_at: string
          family_id: string
          id: string
          name: string
          user_id: string | null
        }
        Insert: {
          archived?: boolean
          created_at?: string
          family_id: string
          id?: string
          name: string
          user_id?: string | null
        }
        Update: {
          archived?: boolean
          created_at?: string
          family_id?: string
          id?: string
          name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gn_players_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      gn_family_game_settings: {
        Row: {
          default_target: number
          family_id: string
          game_id: string
        }
        Insert: {
          default_target: number
          family_id: string
          game_id: string
        }
        Update: {
          default_target?: number
          family_id?: string
          game_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gn_family_game_settings_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gn_family_game_settings_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "gn_games"
            referencedColumns: ["id"]
          },
        ]
      }
      gn_sessions: {
        Row: {
          created_at: string
          created_by: string | null
          family_id: string
          finished_at: string | null
          game_id: string
          id: string
          players: Json
          revision: number
          rounds: Json
          rules: Json
          status: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          family_id: string
          finished_at?: string | null
          game_id: string
          id?: string
          players: Json
          revision?: number
          rounds?: Json
          rules?: Json
          status?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          family_id?: string
          finished_at?: string | null
          game_id?: string
          id?: string
          players?: Json
          revision?: number
          rounds?: Json
          rules?: Json
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "gn_sessions_family_id_fkey"
            columns: ["family_id"]
            isOneToOne: false
            referencedRelation: "family_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gn_sessions_game_id_fkey"
            columns: ["game_id"]
            isOneToOne: false
            referencedRelation: "gn_games"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: { [_ in never]: never }
    Functions: {
      gn_leaderboard_by_format: {
        Args: {
          p_family_id: string
          p_format?: string
          p_from?: string
          p_game_id?: string
          p_min_games?: number
          p_to?: string
        }
        Returns: {
          average_championship_points: number
          average_score: number
          championship_rank: number
          eligible: boolean
          game_id: string
          game_name: string
          game_types: number
          games_played: number
          individual_games: number
          player_id: string
          player_name: string
          rank_basis: string
          rule_variants: number
          team_games: number
          total_score: number
          win_direction: string
          wins: number
        }[]
      }
      gn_start_game: {
        Args: {
          p_family_id: string
          p_game_id: string
          p_player_ids: string[]
          p_target?: number
        }
        Returns: string
      }
      gn_start_team_game: {
        Args: {
          p_family_id: string
          p_game_id: string
          p_player_ids: string[]
          p_target?: number
          p_teams: Json
        }
        Returns: string
      }
      gn_sync_family_players: { Args: { p_family_id: string }; Returns: number }
    }
    Enums: { [_ in never]: never }
    CompositeTypes: { [_ in never]: never }
  }
}
