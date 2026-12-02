using System.Text;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Recruitment.Data;
using Recruitment.Infrastructure;
using Recruitment.Services;
using Recruitment.Workers;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });
builder.Services.AddOpenApi();

builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();

builder.Services.AddDbContext<RecruitmentDbContext>(options =>
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection")));
builder.Services.AddHealthChecks().AddDbContextCheck<RecruitmentDbContext>();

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

var offerServiceUrl = builder.Configuration["Services:OfferUrl"]
                      ?? throw new InvalidOperationException("Missing config: Services:OfferUrl");
var userServiceUrl = builder.Configuration["Services:UserUrl"]
                     ?? throw new InvalidOperationException("Missing config: Services:UserUrl");
var aiServiceUrl = builder.Configuration["Services:AiUrl"]
                   ?? throw new InvalidOperationException("Missing config: Services:AiUrl");
var internalApiKey = builder.Configuration["InternalApiKey"]
                     ?? throw new InvalidOperationException("Missing config: InternalApiKey");

builder.Services.AddHttpClient<IOfferServiceClient, OfferServiceClient>(c =>
        c.BaseAddress = new Uri(offerServiceUrl))
    .AddStandardResilienceHandler();

builder.Services.AddHttpClient<IUserServiceClient, UserServiceClient>(c =>
    {
        c.BaseAddress = new Uri(userServiceUrl);
        c.DefaultRequestHeaders.Add("X-Api-Key", internalApiKey);
    })
    .AddStandardResilienceHandler();

builder.Services.AddHttpClient<IAiServiceClient, AiServiceClient>(c =>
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

builder.Services.AddScoped<IApplicationService, ApplicationService>();
builder.Services.AddScoped<IAiEvaluationService, AiEvaluationService>();
builder.Services.AddHostedService<AiEvaluationWorker>();

var app = builder.Build();

app.UseExceptionHandler();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<RecruitmentDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapHealthChecks("/health");
app.MapControllers();

app.Run();
