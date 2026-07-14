const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  PermissionFlagsBits,
  REST,
  Routes,
  SlashCommandBuilder,
} = require("discord.js");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const TOKEN = process.env.DISCORD_TOKEN;
const WELCOME_CHANNEL_NAME = "welcome"; // غيّر هذا لاسم روم الترحيب عندك

// ============ تعريف أوامر السلاش ============
const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("يفحص سرعة استجابة البوت"),

  new SlashCommandBuilder().setName("serverinfo").setDescription("يعرض معلومات عن السيرفر"),

  new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("يعرض معلومات عن عضو")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو")),

  new SlashCommandBuilder()
    .setName("kick")
    .setDescription("طرد عضو من السيرفر")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    .addStringOption((opt) => opt.setName("reason").setDescription("السبب"))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),

  new SlashCommandBuilder()
    .setName("ban")
    .setDescription("حظر عضو من السيرفر")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    .addStringOption((opt) => opt.setName("reason").setDescription("السبب"))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("unban")
    .setDescription("فك الحظر عن مستخدم عبر الآيدي")
    .addStringOption((opt) => opt.setName("user_id").setDescription("آيدي المستخدم").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

  new SlashCommandBuilder()
    .setName("mute")
    .setDescription("كتم عضو لفترة محددة (بالدقائق)")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    .addIntegerOption((opt) => opt.setName("minutes").setDescription("عدد الدقائق").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("unmute")
    .setDescription("فك الكتم عن عضو")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),

  new SlashCommandBuilder()
    .setName("clear")
    .setDescription("مسح عدد من الرسائل في الروم")
    .addIntegerOption((opt) => opt.setName("amount").setDescription("عدد الرسائل").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  new SlashCommandBuilder()
    .setName("warn")
    .setDescription("إعطاء تحذير لعضو")
    .addUserOption((opt) => opt.setName("member").setDescription("العضو").setRequired(true))
    .addStringOption((opt) => opt.setName("reason").setDescription("السبب").setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
].map((cmd) => cmd.toJSON());

// ============ عند تشغيل البوت ============
client.once("ready", async () => {
  console.log(`✅ تم تسجيل الدخول باسم: ${client.user.tag}`);
  const rest = new REST({ version: "10" }).setToken(TOKEN);
  try {
    await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
    console.log("✅ تمت مزامنة أوامر السلاش (/)");
  } catch (err) {
    console.error("⚠️ خطأ بالمزامنة:", err);
  }
});

// ============ رسالة ترحيب للأعضاء الجدد ============
client.on("guildMemberAdd", async (member) => {
  const channel = member.guild.channels.cache.find((c) => c.name === WELCOME_CHANNEL_NAME);
  if (!channel) return;
  const embed = new EmbedBuilder()
    .setTitle("🎉 عضو جديد انضم!")
    .setDescription(`أهلاً وسهلاً ${member} بسيرفر **${member.guild.name}**!`)
    .setThumbnail(member.user.displayAvatarURL())
    .setColor(0x57f287);
  channel.send({ embeds: [embed] });
});

// ============ معالجة أوامر السلاش ============
client.on("interactionCreate", async (interaction) => {
  if (!interaction.isChatInputCommand()) return;
  const { commandName, options, guild, member, channel } = interaction;

  try {
    if (commandName === "ping") {
      await interaction.reply(`🏓 Pong! سرعة البوت: ${client.ws.ping}ms`);
    }

    else if (commandName === "serverinfo") {
      const embed = new EmbedBuilder()
        .setTitle(`معلومات سيرفر ${guild.name}`)
        .setThumbnail(guild.iconURL())
        .addFields(
          { name: "عدد الأعضاء", value: `${guild.memberCount}`, inline: true },
          { name: "تاريخ الإنشاء", value: guild.createdAt.toISOString().split("T")[0], inline: true }
        )
        .setColor(0x5865f2);
      await interaction.reply({ embeds: [embed] });
    }

    else if (commandName === "userinfo") {
      const target = options.getMember("member") || member;
      const embed = new EmbedBuilder()
        .setTitle(`معلومات ${target.displayName}`)
        .setThumbnail(target.user.displayAvatarURL())
        .addFields(
          { name: "اسم المستخدم", value: `${target.user.tag}`, inline: true },
          { name: "تاريخ الانضمام", value: target.joinedAt.toISOString().split("T")[0], inline: true },
          { name: "تاريخ إنشاء الحساب", value: target.user.createdAt.toISOString().split("T")[0], inline: true }
        )
        .setColor(0x5865f2);
      await interaction.reply({ embeds: [embed] });
    }

    else if (commandName === "kick") {
      const target = options.getMember("member");
      const reason = options.getString("reason") || "غير محدد";
      await target.kick(reason);
      await interaction.reply(`👢 تم طرد ${target} | السبب: ${reason}`);
    }

    else if (commandName === "ban") {
      const target = options.getMember("member");
      const reason = options.getString("reason") || "غير محدد";
      await target.ban({ reason });
      await interaction.reply(`🔨 تم حظر ${target} | السبب: ${reason}`);
    }

    else if (commandName === "unban") {
      const userId = options.getString("user_id");
      await guild.members.unban(userId);
      await interaction.reply(`✅ تم فك الحظر عن المستخدم صاحب الآيدي ${userId}`);
    }

    else if (commandName === "mute") {
      const target = options.getMember("member");
      const minutes = options.getInteger("minutes");
      await target.timeout(minutes * 60 * 1000);
      await interaction.reply(`🔇 تم كتم ${target} لمدة ${minutes} دقيقة`);
    }

    else if (commandName === "unmute") {
      const target = options.getMember("member");
      await target.timeout(null);
      await interaction.reply(`🔊 تم فك الكتم عن ${target}`);
    }

    else if (commandName === "clear") {
      const amount = options.getInteger("amount");
      const deleted = await channel.bulkDelete(amount, true);
      await interaction.reply({ content: `🧹 تم مسح ${deleted.size} رسالة`, ephemeral: true });
    }

    else if (commandName === "warn") {
      const target = options.getMember("member");
      const reason = options.getString("reason");
      const embed = new EmbedBuilder()
        .setTitle("⚠️ تحذير")
        .addFields(
          { name: "العضو", value: `${target}` },
          { name: "السبب", value: reason },
          { name: "بواسطة", value: `${member}` }
        )
        .setColor(0xffa500);
      await interaction.reply({ embeds: [embed] });
      target.send(`⚠️ تم تحذيرك في سيرفر **${guild.name}** بسبب: ${reason}`).catch(() => {});
    }
  } catch (err) {
    console.error(err);
    const msg = "❌ صار خطأ أو ما عندك صلاحية تسوي هذا الأمر.";
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ content: msg, ephemeral: true });
    } else {
      await interaction.reply({ content: msg, ephemeral: true });
    }
  }
});

client.login(TOKEN);
