package com.nos.flexiunitfirewall.engine

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DnsQuestionParserTest {

    private fun createDnsQuery(
        domain: String,
        queryType: Int = 1,
        queryClass: Int = 1,
        questionCount: Int = 1,
        flags: Int = 0x0100
    ): ByteArray {
        val output = mutableListOf<Byte>()

        fun addShort(value: Int) {
            output.add(((value shr 8) and 0xFF).toByte())
            output.add((value and 0xFF).toByte())
        }

        addShort(0x1234)
        addShort(flags)
        addShort(questionCount)
        addShort(0)
        addShort(0)
        addShort(0)

        domain.split(".").forEach { label ->
            val bytes = label.toByteArray(Charsets.US_ASCII)
            output.add(bytes.size.toByte())
            bytes.forEach { output.add(it) }
        }

        output.add(0)
        addShort(queryType)
        addShort(queryClass)

        return output.toByteArray()
    }

    @Test
    fun validDnsQueryIsParsed() {
        val packet = createDnsQuery("example.com")

        val result = DnsQuestionParser.parse(packet)

        assertTrue(result.isSuccess)

        val question = result.getOrThrow()

        assertEquals("example.com", question.domain)
        assertEquals(1, question.queryType)
        assertEquals(1, question.queryClass)
    }

    @Test
    fun domainIsNormalizedToLowercase() {
        val packet = createDnsQuery("Example.COM")

        val result = DnsQuestionParser.parse(packet)

        assertTrue(result.isSuccess)
        assertEquals("example.com", result.getOrThrow().domain)
    }

    @Test
    fun dnsResponsePacketIsRejected() {
        val packet = createDnsQuery(
            domain = "example.com",
            flags = 0x8180
        )

        val result = DnsQuestionParser.parse(packet)

        assertFalse(result.isSuccess)
    }

    @Test
    fun multipleQuestionsAreRejected() {
        val packet = createDnsQuery(
            domain = "example.com",
            questionCount = 2
        )

        val result = DnsQuestionParser.parse(packet)

        assertFalse(result.isSuccess)
    }

    @Test
    fun emptyPacketIsRejected() {
        val result = DnsQuestionParser.parse(byteArrayOf())

        assertFalse(result.isSuccess)
    }

    @Test
    fun truncatedPacketIsRejected() {
        val packet = createDnsQuery("example.com")
            .copyOf(15)

        val result = DnsQuestionParser.parse(packet)

        assertFalse(result.isSuccess)
    }

    @Test
    fun invalidDomainLabelLengthIsRejected() {
        val packet = createDnsQuery("example.com")
        packet[12] = 64

        val result = DnsQuestionParser.parse(packet)

        assertFalse(result.isSuccess)
    }

    @Test
    fun unsupportedOpcodeIsRejected() {
        val packet = createDnsQuery(
            domain = "example.com",
            flags = 0x0900
        )

        val result = DnsQuestionParser.parse(packet)

        assertFalse(result.isSuccess)
    }
}
