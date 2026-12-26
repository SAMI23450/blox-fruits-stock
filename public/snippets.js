'use strict';

// Code snippets for GET /api/stock.
// Each snippet takes the full API URL and prints the stock with fruit emojis.
window.SNIPPETS = [
  {
    id: 'python', name: 'Python', icon: '🐍',
    code: (url) => `import json, urllib.request

url = "${url}"
data = json.load(urllib.request.urlopen(url))

for side in ("normal", "mirage"):
    print(side.upper())
    for f in data[side]["items"]:
        print(f["unicode"], f["name"], f"{f['price']:,} Beli")`
  },
  {
    id: 'javascript', name: 'JavaScript', icon: '🟨',
    code: (url) => `// Works in the browser (DevTools) and in Node.js 18+ (node stock.js)
async function main() {
  const res = await fetch("${url}");
  const data = await res.json();

  for (const side of ["normal", "mirage"]) {
    console.log(side.toUpperCase());
    for (const f of data[side].items) {
      console.log(f.unicode, f.name, f.price.toLocaleString(), "Beli");
    }
  }
}

main();`
  },
  {
    id: 'typescript', name: 'TypeScript', icon: '🟦',
    code: (url) => `type Fruit = { name: string; price: number; unicode: string; rarity: string };
type Side = { items: Fruit[]; nextChangeAt: number };
type Stock = { normal: Side; mirage: Side; updatedAt: number };

async function main(): Promise<void> {
  const res = await fetch("${url}");
  const data = (await res.json()) as Stock;

  for (const side of ["normal", "mirage"] as const) {
    console.log(side.toUpperCase());
    for (const f of data[side].items) {
      console.log(f.unicode, f.name, f.price.toLocaleString(), "Beli");
    }
  }
}

main();`
  },
  {
    id: 'curl', name: 'cURL', icon: '🌐',
    code: (url) => `curl -s "${url}" | jq -r '.normal.items[], .mirage.items[] | "\\(.unicode) \\(.name) \\(.price) Beli"'`
  },
  {
    id: 'php', name: 'PHP', icon: '🐘',
    code: (url) => `<?php
$data = json_decode(file_get_contents("${url}"), true);

foreach (["normal", "mirage"] as $side) {
    echo strtoupper($side) . "\\n";
    foreach ($data[$side]["items"] as $f) {
        echo $f["unicode"] . " " . $f["name"] . " " . number_format($f["price"]) . " Beli\\n";
    }
}`
  },
  {
    id: 'ruby', name: 'Ruby', icon: '💎',
    code: (url) => `require "json"
require "open-uri"

data = JSON.parse(URI.open("${url}").read)

["normal", "mirage"].each do |side|
  puts side.upcase
  data[side]["items"].each do |f|
    puts [f["unicode"], f["name"], f["price"], "Beli"].join(" ")
  end
end`
  },
  {
    id: 'go', name: 'Go', icon: '🐹',
    code: (url) => `package main

import (
	"encoding/json"
	"fmt"
	"net/http"
)

type Fruit struct {
	Name    string \`json:"name"\`
	Price   int    \`json:"price"\`
	Unicode string \`json:"unicode"\`
}
type Side struct {
	Items []Fruit \`json:"items"\`
}
type Stock struct {
	Normal Side \`json:"normal"\`
	Mirage Side \`json:"mirage"\`
}

func main() {
	res, err := http.Get("${url}")
	if err != nil {
		panic(err)
	}
	defer res.Body.Close()

	var stock Stock
	if err := json.NewDecoder(res.Body).Decode(&stock); err != nil {
		panic(err)
	}

	for _, s := range []struct {
		Label string
		Side  Side
	}{{"NORMAL", stock.Normal}, {"MIRAGE", stock.Mirage}} {
		fmt.Println(s.Label)
		for _, f := range s.Side.Items {
			fmt.Printf("%s %s %d Beli\\n", f.Unicode, f.Name, f.Price)
		}
	}
}`
  },
  {
    id: 'rust', name: 'Rust', icon: '🦀',
    code: (url) => `// Cargo.toml:
// ureq = { version = "2", features = ["json"] }
// serde = { version = "1", features = ["derive"] }
use serde::Deserialize;

#[derive(Deserialize)]
struct Fruit { name: String, price: u64, unicode: String }
#[derive(Deserialize)]
struct Side { items: Vec<Fruit> }
#[derive(Deserialize)]
struct Stock { normal: Side, mirage: Side }

fn main() {
    let stock: Stock = ureq::get("${url}").call().unwrap().into_json().unwrap();
    for (label, side) in [("NORMAL", stock.normal), ("MIRAGE", stock.mirage)] {
        println!("{label}");
        for f in side.items {
            println!("{} {} {} Beli", f.unicode, f.name, f.price);
        }
    }
}`
  },
  {
    id: 'java', name: 'Java', icon: '☕',
    code: (url) => `// Java 11+, no extra libraries
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class Stock {
    public static void main(String[] args) throws Exception {
        var client = HttpClient.newHttpClient();
        var req = HttpRequest.newBuilder(URI.create("${url}")).build();
        var body = client.send(req, HttpResponse.BodyHandlers.ofString()).body();

        var p = Pattern.compile("\\"(name|price|unicode)\\":\\\\s*(\\"[^\\"]*\\"|\\\\d+)");
        Matcher m = p.matcher(body);
        while (m.find()) {
            System.out.println(m.group(1) + " = " + m.group(2));
        }
    }
}`
  },
  {
    id: 'csharp', name: 'C#', icon: '#️⃣',
    code: (url) => `// .NET 6+, top-level statements (Program.cs)
using System.Net.Http;
using System.Text.Json;

var http = new HttpClient();
var json = await http.GetStringAsync("${url}");
using var doc = JsonDocument.Parse(json);

foreach (var side in new[] { "normal", "mirage" })
{
    Console.WriteLine(side.ToUpper());
    foreach (var f in doc.RootElement.GetProperty(side).GetProperty("items").EnumerateArray())
    {
        Console.WriteLine($"{f.GetProperty("unicode").GetString()} {f.GetProperty("name").GetString()} {f.GetProperty("price").GetInt64()} Beli");
    }
}`
  },
  {
    id: 'cpp', name: 'C++', icon: '➕',
    code: (url) => `// Build: g++ stock.cpp -lcurl  (needs libcurl)
#include <curl/curl.h>
#include <iostream>
#include <string>

static size_t write(char* ptr, size_t size, size_t nmemb, std::string* out) {
    out->append(ptr, size * nmemb);
    return size * nmemb;
}

int main() {
    CURL* curl = curl_easy_init();
    std::string body;
    curl_easy_setopt(curl, CURLOPT_URL, "${url}");
    curl_easy_setopt(curl, CURLOPT_WRITEFUNCTION, write);
    curl_easy_setopt(curl, CURLOPT_WRITEDATA, &body);
    curl_easy_perform(curl);
    curl_easy_cleanup(curl);
    std::cout << body << "\\n";
}`
  },
  {
    id: 'kotlin', name: 'Kotlin', icon: '🟪',
    code: (url) => `import java.net.URI

fun main() {
    // Prints the stock JSON, emojis included
    val body = URI("${url}").toURL().readText(Charsets.UTF_8)
    println(body)
}`
  },
  {
    id: 'swift', name: 'Swift', icon: '🐦',
    code: (url) => `// Run with: swift stock.swift
import Foundation

struct Fruit: Decodable { let name: String; let price: Int; let unicode: String }
struct Side: Decodable { let items: [Fruit] }
struct Stock: Decodable { let normal: Side; let mirage: Side }

let data = try Data(contentsOf: URL(string: "${url}")!)
let stock = try JSONDecoder().decode(Stock.self, from: data)

for (label, side) in [("NORMAL", stock.normal), ("MIRAGE", stock.mirage)] {
    print(label)
    for f in side.items {
        print(f.unicode, f.name, f.price, "Beli")
    }
}`
  },
  {
    id: 'dart', name: 'Dart', icon: '🎯',
    code: (url) => `// pubspec.yaml: http: ^1.2.0
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<void> main() async {
  final res = await http.get(Uri.parse('${url}'));
  final data = jsonDecode(res.body) as Map<String, dynamic>;

  for (final side in ['normal', 'mirage']) {
    print(side.toUpperCase());
    for (final f in data[side]['items'] as List) {
      print(f['unicode'] + ' ' + f['name'] + ' ' + f['price'].toString() + ' Beli');
    }
  }
}`
  },
  {
    id: 'lua', name: 'Lua', icon: '🌙',
    code: (url) => `-- Needs luasocket: luarocks install luasocket
local http = require("socket.http")
local body = http.request("${url}")
print(body)`
  },
  {
    id: 'bash', name: 'Bash', icon: '🐚',
    code: (url) => `# Needs curl and jq
for side in normal mirage; do
  echo "$side"
  curl -s "${url}" | jq -r --arg s "$side" '.[$s].items[] | "\\(.unicode) \\(.name) \\(.price) Beli"'
done`
  },
  {
    id: 'powershell', name: 'PowerShell', icon: '⚡',
    code: (url) => `$data = Invoke-RestMethod "${url}"

foreach ($side in "normal", "mirage") {
    $side.ToUpper()
    foreach ($f in $data.$side.items) {
        "$($f.unicode) $($f.name) $($f.price) Beli"
    }
}`
  }
];
