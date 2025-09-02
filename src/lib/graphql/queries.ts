import { gql } from '@apollo/client'

export const GET_ANALYSIS = gql`
  query GetAnalysis($id: ID!) {
    analysis(id: $id) {
      id
      source
      status
      meta {
        title
        author
        durationSec
        url
      }
      tldr {
        brief
        standard
        deep
        tags
        rating
        toxicityScore
      }
      chapters {
        startSec
        endSec
        title
        summary
        keyQuotes
      }
      transcript {
        start
        end
        text
        confidence
      }
      thumbnails {
        timeSec
        url
        previewUrl
      }
      classification {
        topics
        contentType
        safety {
          nsfw
          violence
          toxicity
        }
        sentiment
        entities
      }
      createdAt
      updatedAt
      errorMessage
    }
  }
`

export const GET_ANALYSES = gql`
  query GetAnalyses($limit: Int, $offset: Int) {
    analyses(limit: $limit, offset: $offset) {
      id
      source
      status
      meta {
        title
        author
        durationSec
        url
      }
      createdAt
      updatedAt
      errorMessage
    }
  }
`

export const ANALYZE_YOUTUBE = gql`
  mutation AnalyzeYouTube($input: AnalyzeYouTubeInput!) {
    analyzeYouTube(input: $input) {
      id
      source
      status
      meta {
        url
      }
      createdAt
      updatedAt
    }
  }
`

export const ANALYZE_UPLOAD = gql`
  mutation AnalyzeUpload($input: AnalyzeUploadInput!) {
    analyzeUpload(input: $input) {
      id
      source
      status
      createdAt
      updatedAt
    }
  }
`

export const ANALYSIS_PROGRESS_SUBSCRIPTION = gql`
  subscription AnalysisProgress($id: ID!) {
    analysisProgress(id: $id) {
      id
      status
      stage
      percentage
      error
    }
  }
`