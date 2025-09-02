import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client'
import { setContext } from '@apollo/client/link/context'
import { onError } from '@apollo/client/link/error'

const httpLink = createHttpLink({
    uri: '/api/graphql',
})

const authLink = setContext((_, { headers }) => {
    return {
        headers: {
            ...headers,
        }
    }
})

const errorLink = onError(({ graphQLErrors, networkError, operation, forward }) => {
    if (graphQLErrors) {
        graphQLErrors.forEach(({ message, locations, path }) => {
            console.error(
                `GraphQL error: Message: ${message}, Location: ${locations}, Path: ${path}`
            )
        })
    }

    if (networkError) {
        console.error(`Network error: ${networkError}`)
    }
})

const client = new ApolloClient({
    link: from([errorLink, authLink, httpLink]),
    cache: new InMemoryCache({
        typePolicies: {
            Analysis: {
                fields: {
                    chapters: {
                        merge: false
                    },
                    transcript: {
                        merge: false
                    },
                    thumbnails: {
                        merge: false
                    }
                }
            }
        }
    }),
    defaultOptions: {
        watchQuery: {
            errorPolicy: 'all'
        },
        query: {
            errorPolicy: 'all'
        }
    }
})

export default client