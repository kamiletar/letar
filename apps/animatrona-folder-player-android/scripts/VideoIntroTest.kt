package com.letar.animatrona.player

import java.io.File
import kotlin.random.Random

fun main(args: Array<String>) {
    fun video(values: List<Int>) = videoSignature("video/avc", values.mapIndexed { i, n -> i * 40000L to n })
    val random = Random(23)
    fun noise(size: Int) = List(size) { random.nextInt(500, 30000) }
    val op = noise(1500)
    val a = video(noise(4600) + op + noise(1400))
    val b = video(noise(3700) + op + noise(2300))
    val found = checkNotNull(a.match(b, true, 3000.0) { true })
    check(found.first in 183.0..185.0 && found.second in 243.0..245.0)
    check(a.match(b, true, 3000.0) { false } == null)
    for (other in listOf(noise(7500), List(7500) { 9000 }, op.take(400) + noise(7100))) {
        check(a.match(video(other), true, 3000.0) { true } == null)
    }
    fun read(path: String) = videoSignature("video/avc", File(path).readLines().map {
        val fields = it.split(" ")
        fields[0].toLong() to fields[1].toInt()
    })
    if (args.isNotEmpty()) for (path in args.drop(1)) {
        println(read(args[0]).match(read(path), true, 3000.0) { true })
        println(read(path).match(read(args[0]), true, 3000.0) { true })
    }
}
