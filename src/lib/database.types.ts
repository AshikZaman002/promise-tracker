export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      promises: {
        Row: {
          id: string;
          politician: string;
          title: string;
          description: string;
          status: "kept" | "in_progress" | "broken";
          category: "Healthcare" | "Economy" | "Governance" | "Infrastructure";
          evidence_urls: string[];
          date_made: string | null;
          date_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          politician: string;
          title: string;
          description: string;
          status: "kept" | "in_progress" | "broken";
          category: "Healthcare" | "Economy" | "Governance" | "Infrastructure";
          evidence_urls?: string[];
          date_made?: string | null;
          date_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          politician?: string;
          title?: string;
          description?: string;
          status?: "kept" | "in_progress" | "broken";
          category?: "Healthcare" | "Economy" | "Governance" | "Infrastructure";
          evidence_urls?: string[];
          date_made?: string | null;
          date_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {};
    Functions: {};
    Enums: {
      promise_status: "kept" | "in_progress" | "broken";
      policy_category: "Healthcare" | "Economy" | "Governance" | "Infrastructure";
    };
    CompositeTypes: {};
  };
}
