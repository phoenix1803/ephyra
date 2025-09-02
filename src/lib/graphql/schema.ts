import { gql } from '@apollo/client'

export const typeDefs = gql`
  scalar DateTime
  scalar JSON

  enum AnalysisSource {
    YOUTUBE
    UPLOAD
  }

  enum AnalysisStatus {
    QUEUED
    PROCESSING
    TRANSCRIBING
    ENRICHING
    COMPLETED
    ERROR
  }

  type VideoMeta {
    title: String
    author: String
    durationSec: Int
    url: String
    viewCount: Int
    publishDate: String
  }

  type TLDR {
    brief: String!
    standard: String!
    deep: String!
    tags: [String!]!
    rating: String
    toxicityScore: Float
  }

  type Chapter {
    startSec: Int!
    endSec: Int!
    title: String!
    summary: String
    keyQuotes: [String!]
  }

  type TranscriptLine {
    start: Float!
    end: Float!
    text: String!
    confidence: Float
  }

  type Thumbnail {
    timeSec: Float!
    url: String!
    previewUrl: String
  }

  type SafetyScores {
    nsfw: Float!
    violence: Float!
    toxicity: Float!
  }

  type Classification {
    topics: [String!]!
    contentType: String!
    safety: SafetyScores!
    sentiment: Float!
    entities: [String!]!
  }

  type Analysis {
    id: ID!
    source: AnalysisSource!
    status: AnalysisStatus!
    meta: VideoMeta
    tldr: TLDR
    chapters: [Chapter!]!
    transcript: [TranscriptLine!]!
    thumbnails: [Thumbnail!]!
    classification: Classification
    createdAt: DateTime!
    updatedAt: DateTime!
    errorMessage: String
  }

  type AnalysisProgress {
    id: ID!
    status: AnalysisStatus!
    stage: String!
    percentage: Int!
    error: String
  }

  input AnalysisOptions {
    detail: String = "standard"
    language: String = "auto"
    includeVision: Boolean = true
  }

  input AnalyzeYouTubeInput {
    url: String!
    options: AnalysisOptions
  }

  input AnalyzeUploadInput {
    fileKey: String!
    options: AnalysisOptions
  }

  type Query {
    analysis(id: ID!): Analysis
    analyses(limit: Int = 10, offset: Int = 0): [Analysis!]!
  }

  type Mutation {
    analyzeYouTube(input: AnalyzeYouTubeInput!): Analysis!
    analyzeUpload(input: AnalyzeUploadInput!): Analysis!
  }

  type Subscription {
    analysisProgress(id: ID!): AnalysisProgress!
  }
`