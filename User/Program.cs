using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using User.Data;
using User.Infrastructure;
using User.Services;
using User.Workers;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddDbContext<UserDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddHealthChecks().AddDbContextCheck<UserDbContext>();

var jwtSettings = builder.Configuration.GetSection("Jwt");
var key = Encoding.UTF8.GetBytes(jwtSettings["Key"] ?? throw new InvalidOperationException("JWT Key missing"));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key),
            ValidateIssuer = true,
            ValidIssuer = jwtSettings["Issuer"],
            ValidateAudience = true,
            ValidAudience = jwtSettings["Audience"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero
        };
    });
builder.Services.AddAuthorization();

builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<ICvService, CvService>();
builder.Services.AddScoped<IFileStorage, LocalFileStorage>();

var aiServiceUrl = builder.Configuration["Services:AiUrl"]
                   ?? throw new InvalidOperationException("Missing config: Services:AiUrl");
var recruitmentServiceUrl = builder.Configuration["Services:RecruitmentUrl"]
                            ?? throw new InvalidOperationException("Missing config: Services:RecruitmentUrl");
var internalApiKey = builder.Configuration["InternalApiKey"]
                     ?? throw new InvalidOperationException("Missing config: InternalApiKey");

builder.Services.AddHttpClient<ICvParserClient, CvParserClient>(c =>
    {
        c.BaseAddress = new Uri(aiServiceUrl);
        c.Timeout = Timeout.InfiniteTimeSpan;
    })
    .AddStandardResilienceHandler(o =>
    {
        o.Retry.ShouldHandle = _ => ValueTask.FromResult(false);
        o.AttemptTimeout.Timeout = TimeSpan.FromMinutes(10);
        o.TotalRequestTimeout.Timeout = TimeSpan.FromMinutes(11);
        o.CircuitBreaker.SamplingDuration = TimeSpan.FromMinutes(20);
        o.CircuitBreaker.MinimumThroughput = 3;
        o.CircuitBreaker.BreakDuration = TimeSpan.FromSeconds(30);
    });

builder.Services.AddHttpClient<IRecruitmentServiceClient, RecruitmentServiceClient>(c =>
    {
        c.BaseAddress = new Uri(recruitmentServiceUrl);
        c.DefaultRequestHeaders.Add("X-Api-Key", internalApiKey);
    })
    .AddStandardResilienceHandler();

builder.Services.AddHostedService<CvParsingWorker>();

var app = builder.Build();

app.UseExceptionHandler();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<UserDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health");
app.MapControllers();

app.Run();
