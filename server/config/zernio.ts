import {Zernio} from '@zernio/node'

// The SDK rejects empty keys in its constructor. Keep local drafting independent.
const apiKey = process.env.ZERNIO_API_KEY?.trim()
const zernio = apiKey ? new Zernio({ apiKey, baseURL: "https://zernio.com/api" }) : null

export default zernio