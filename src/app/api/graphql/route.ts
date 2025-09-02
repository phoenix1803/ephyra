import { ApolloServer } from '@apollo/server'
import { startServerAndCreateNextHandler } from '@as-integrations/next'
import { typeDefs } from '@/lib/graphql/schema'
import { resolvers } from '@/lib/graphql/resolvers'
import { createClient } from '@/lib/supabase'

const server = new ApolloServer({
    typeDefs,
    resolvers,
})

const handler = startServerAndCreateNextHandler(server, {
    context: async () => ({
        supabase: createClient()
    })
})

export async function GET(request: Request) {
    return handler(request)
}

export async function POST(request: Request) {
    return handler(request)
}