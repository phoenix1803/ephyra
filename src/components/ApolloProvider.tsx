'use client'

import { ApolloProvider as BaseApolloProvider } from '@apollo/client/react'
import client from '@/lib/apollo-client'

interface ApolloProviderProps {
    children: React.ReactNode
}

export default function ApolloProvider({ children }: ApolloProviderProps) {
    return (
        <BaseApolloProvider client={client}>
            {children}
        </BaseApolloProvider>
    )
}